import { Component, useEffect, useMemo, useRef, useState } from "react";
import { initializeApp } from "firebase/app";
import {
  getFirestore, doc, getDoc, setDoc, onSnapshot,
  collection, getDocs, deleteDoc, query, where
} from "firebase/firestore";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

/* ── 상수 ── */
const C={p:'#C97B84',pd:'#8B5A60',pl:'#E8C5C0',pk:'#F5E1DD',cr:'#FAF3F0',td:'#3D2828',tm:'#7A5C5C',al:'#D94343',go:'#B89968'};
const BASE_CATS=['헤어','피부','네일','속눈썹','반영구','왁싱','아로마테라피'];
const BASE_IC={헤어:'✂',피부:'🪷',네일:'💅',속눈썹:'👁',반영구:'✨',왁싱:'🖌',아로마테라피:'🌿'};
const CC=['#C97B84','#B89968','#6B8F71','#7B9EC1','#C4A882','#A882C4','#82C4B8','#C47B7B','#7BC4C0'];
const BASE_FIELDS={
  헤어:['시술 종류','사용 제품/약제','컬러 코드','펌 방식','특이사항'],
  피부:['관리 프로그램','사용 기기','사용 앰플/제품','피부 타입','자극도'],
  네일:['시술 종류','컬러','사용 젤/브랜드','길이/모양','유지 기간'],
  속눈썹:['컬','두께','길이','가닥 수','사용 글루/영양제'],
  반영구:['색상','기법','사용 색소/마취크림','디자인','회차'],
  왁싱:['시술 부위','사용 왁스 종류','피부 타입','진정 케어 제품','권장 주기'],
  아로마테라피:['관리 프로그램','관리 부위','사용 오일/블렌딩','관리 시간','기대 효과'],
};
const BASE_PROD={헤어:'사용 제품/약제',피부:'사용 앰플/제품',네일:'사용 젤/브랜드',속눈썹:'사용 글루/영양제',반영구:'사용 색소/마취크림',왁싱:'사용 왁스 종류',아로마테라피:'사용 오일/블렌딩'};
const HC0={
  헤어:'매일 미지근한 물로 부드럽게 샴푸하고 두피와 모발을 충분히 말려주세요.\n컬러 유지가 필요한 경우 컬러 전용 샴푸와 트리트먼트를 사용해주세요.\n건조함이 느껴지면 헤어 에센스나 수분팩으로 꾸준히 관리해주세요.',
  피부:'세안 후 보습제를 충분히 발라 피부 장벽이 건조해지지 않게 해주세요.\n외출 전 자외선 차단제를 꼼꼼히 발라주세요.\n피부가 예민한 기간에는 새로운 화장품을 갑자기 바꾸지 않는 것을 권장합니다.',
  네일:'큐티클 오일을 매일 발라 건조함과 들뜸을 예방해주세요.\n손을 자주 쓰는 경우 핸드크림을 수시로 발라주세요.\n유지 기간이 지나 들뜸이 생기면 뜯지 말고 제거 또는 리터치를 권장합니다.',
  속눈썹:'전용 브러시로 결을 가볍게 정리해주세요.\n클렌징 시 속눈썹 방향을 따라 부드럽게 닦아주세요.\n건조하거나 힘이 약한 모는 영양제 사용을 권장합니다.',
  반영구:'재생크림은 안내받은 기간 동안 얇게 발라주세요.\n각질이 떨어진 뒤에도 색이 안정될 때까지 보습과 자외선 관리를 해주세요.\n리터치 시기에 맞춰 방문하시면 색과 디자인 완성도가 좋아집니다.',
  왁싱:'시술 부위는 보습을 충분히 해 피부 건조를 예방해주세요.\n인그로운 헤어 예방을 위해 피부가 안정된 뒤 가벼운 각질 관리를 해주세요.\n권장 주기에 맞춰 관리하면 모가 더 깔끔하게 정돈됩니다.',
  아로마테라피:'관리 후 물을 충분히 마시고 몸을 따뜻하게 유지해주세요.\n무리한 활동보다는 가벼운 스트레칭과 휴식을 권장합니다.\n꾸준히 관리하면 몸의 긴장 완화에 도움이 됩니다.',
};
const AFTER0={
  헤어:['시술 당일에는 뜨거운 열기구와 강한 스타일링을 피해주세요.','염색·펌 후 두피가 예민할 수 있으니 긁거나 강하게 문지르지 마세요.','따가움이나 붉어짐이 오래 지속되면 샵으로 문의해주세요.'].join('\n'),
  피부:['시술 당일에는 사우나, 음주, 격한 운동을 피해주세요.','스크럽·필링·레티놀처럼 자극이 강한 제품은 며칠간 쉬어주세요.','붉어짐, 따가움이 심하거나 오래 지속되면 샵으로 문의해주세요.'].join('\n'),
  네일:['시술 직후 손톱 끝으로 물건을 긁거나 뜯는 행동을 피해주세요.','장시간 물에 담그는 행동은 들뜸을 유발할 수 있어요.','들뜸이 생기면 억지로 떼지 말고 샵에 문의해주세요.'].join('\n'),
  속눈썹:['시술 후 24시간은 물, 스팀, 사우나를 피해주세요.','눈을 세게 비비거나 엎드려 자는 행동은 피해주세요.','마스카라와 뷰러 사용은 컬 안정 후 권장합니다.'].join('\n'),
  반영구:['시술 후 1주일간 물, 땀, 사우나, 음주를 피해주세요.','각질은 자연스럽게 떨어지도록 두고 절대 떼지 마세요.','붉어짐, 진물, 통증이 심하면 샵으로 바로 문의해주세요.'].join('\n'),
  왁싱:['시술 후 24시간은 사우나, 음주, 격한 운동을 피해주세요.','시술 부위를 손으로 만지거나 꽉 끼는 옷으로 자극하지 마세요.','붉은기나 따가움은 일시적일 수 있으나 오래 지속되면 문의해주세요.'].join('\n'),
  아로마테라피:['관리 당일에는 무리한 운동과 과음은 피해주세요.','몸이 나른하거나 가벼운 순환 반응이 느껴질 수 있어요.','불편감이 지속되면 샵으로 문의해주세요.'].join('\n'),
};

// ── 공통 질문 (모든 분야 앞에 붙음) ──
const COMMON_QUESTIONS = [
  { id: 'c1', label: '이름', type: 'text', required: true },
  { id: 'c2', label: '연락처', type: 'text', required: true },
  { id: 'c3', label: '알러지 또는 피부 예민 반응이 있으신가요?', type: 'textarea', required: false, placeholder: '예) 특정 크림 발진, 금속 알러지 등 / 없으면 없음' },
  { id: 'c4', label: '임신 중이거나 수유 중이신가요?', type: 'radio', options: ['아니요', '예'], required: true },
  { id: 'c5', label: '현재 복용 중인 약이 있으신가요?', type: 'radio', options: ['없음', '있음 (아래 적어주세요)'], required: true },
  { id: 'c5_detail', label: '복용 약 이름 (있는 경우)', type: 'text', required: false, placeholder: '예) 혈압약, 항응고제 등', showIf: { id: 'c5', value: '있음 (아래 적어주세요)' } },
];

// ── 분야별 전용 질문 ──
const CAT_QUESTIONS = {
  반영구: [
    { id: 'p1', label: '시술 희망 부위', type: 'radio', options: ['눈썹', '아이라이너', '헤어라인', '입술', '기타'], required: true },
    { id: 'p2', label: '기존 반영구 시술 경험이 있으신가요?', type: 'radio', options: ['없음 (처음)', '있음 (타샵)', '있음 (본샵 재방문)'], required: true },
    { id: 'p3', label: '눈썹 문신·반영구가 남아있나요?', type: 'radio', options: ['없음 (깨끗)', '흐릿하게 남아있음', '진하게 남아있음'], required: true },
    { id: 'p4', label: '최근 1개월 내 해당 부위에 시술(레이저, 필링, 보톡스 등)을 받으셨나요?', type: 'radio', options: ['아니요', '예'], required: true },
    { id: 'p5', label: '켈로이드(흉터가 심하게 부풀어 오르는 체질) 체질이신가요?', type: 'radio', options: ['아니요', '예 / 잘 모름'], required: true },
    { id: 'p6', label: '원하시는 스타일이나 참고 이미지가 있으면 알려주세요', type: 'textarea', required: false, placeholder: '예) 자연스러운 내추럴, 진한 스모키 등' },
  ],
  속눈썹: [
    { id: 's1', label: '희망 시술 종류', type: 'radio', options: ['속눈썹 연장', '속눈썹 펌', '속눈썹 영양'], required: true },
    { id: 's2', label: '현재 속눈썹 연장이 남아있나요?', type: 'radio', options: ['없음 (제거 완료)', '일부 남아있음', '많이 남아있음'], required: true },
    { id: 's3', label: '글루(접착제) 알러지 경험이 있으신가요?', type: 'radio', options: ['없음', '있음 또는 의심됨'], required: true },
    { id: 's4', label: '콘택트렌즈를 착용하시나요?', type: 'radio', options: ['아니요', '예 (시술 당일 제거 필요)'], required: true },
    { id: 's5', label: '희망 컬·두께·길이가 있으시면 알려주세요', type: 'textarea', required: false, placeholder: '예) C컬 0.10mm 11mm / 잘 모르겠어요' },
  ],
  왁싱: [
    { id: 'w1', label: '희망 시술 부위', type: 'radio', options: ['언더암(겨드랑이)', '팔·다리', '비키니(브라질리언)', '얼굴(눈썹·입술 등)', '기타'], required: true },
    { id: 'w2', label: '왁싱 시술 경험이 있으신가요?', type: 'radio', options: ['처음', '경험 있음'], required: true },
    { id: 'w3', label: '최근 1~2일 내 해당 부위에 제모 크림·면도를 하셨나요?', type: 'radio', options: ['아니요', '예'], required: true },
    { id: 'w4', label: '해당 부위 피부에 상처·트러블·피부염이 있나요?', type: 'radio', options: ['없음', '있음'], required: true },
    { id: 'w5', label: '레티놀·AHA·BHA 성분 제품을 최근 사용하셨나요?', type: 'radio', options: ['아니요', '예 (시술 3일 전부터 중단 권장)'], required: false },
  ],
  헤어: [
    { id: 'h1', label: '희망 시술 종류', type: 'radio', options: ['컷', '염색', '펌', '매직·keratin', '두피 케어', '복합'], required: true },
    { id: 'h2', label: '최근 시술 이력이 있으신가요?', type: 'textarea', required: false, placeholder: '예) 2개월 전 탈색 1회, 지난달 반영구 염색 등' },
    { id: 'h3', label: '두피 트러블(염증, 건선 등)이 있으신가요?', type: 'radio', options: ['없음', '있음'], required: true },
    { id: 'h4', label: '원하시는 스타일을 간단히 설명해주세요', type: 'textarea', required: false, placeholder: '예) 레이어드 컷, 밝은 브라운 염색 등' },
  ],
  피부: [
    { id: 'sk1', label: '희망 시술 종류', type: 'radio', options: ['기본 클렌징·스케일링', '수분·진정 관리', 'LED 관리', '여드름 관리', '기타'], required: true },
    { id: 'sk2', label: '피부 타입', type: 'radio', options: ['건성', '지성', '복합성', '민감성', '잘 모름'], required: true },
    { id: 'sk3', label: '최근 피부과 시술(레이저·필링·주사 등)을 받으셨나요?', type: 'radio', options: ['없음', '1개월 이내', '3개월 이내'], required: true },
    { id: 'sk4', label: '현재 피부 고민을 알려주세요', type: 'textarea', required: false, placeholder: '예) 모공, 색소침착, 트러블 등' },
  ],
  네일: [
    { id: 'n1', label: '희망 시술 종류', type: 'radio', options: ['젤네일', '네일 아트', '제거만', '케어·영양'], required: true },
    { id: 'n2', label: '현재 네일이 남아있나요?', type: 'radio', options: ['없음 (셀프 제거)', '젤 남아있음', '아크릴 남아있음'], required: true },
    { id: 'n3', label: '손톱 상태를 알려주세요', type: 'radio', options: ['건강함', '얇고 약함', '들뜸/부러짐 있음'], required: true },
    { id: 'n4', label: '원하시는 스타일·컬러가 있으면 알려주세요', type: 'textarea', required: false, placeholder: '예) 누드 베이지, 글리터 아트 등' },
  ],
  아로마테라피: [
    { id: 'a1', label: '희망 관리 종류', type: 'radio', options: ['전신 아로마', '부분(등·어깨·다리)', '두피·헤드 관리', '기타'], required: true },
    { id: 'a2', label: '특정 향에 민감하거나 기피하는 향이 있나요?', type: 'textarea', required: false, placeholder: '예) 라벤더 향 알러지, 너무 달콤한 향 기피 등' },
    { id: 'a3', label: '근육통·결림이 심한 부위가 있나요?', type: 'textarea', required: false, placeholder: '예) 어깨·목 결림, 종아리 등' },
  ],
};

// ── 동의 항목 (모든 분야 맨 끝에 붙음) ──
const AGREE_QUESTION = {
  id: 'agree', label: '시술 전 주의사항 안내를 확인하였으며, 개인정보 수집·이용(시술 상담 목적)에 동의합니다', type: 'agree', required: true,
};

// 분야에 맞는 전체 질문 배열 반환
function getConsultQuestions(cat) {
  const catQs = CAT_QUESTIONS[cat] || [];
  return [...COMMON_QUESTIONS, ...catQs, AGREE_QUESTION];
}

// 하위 호환용 (분야 없을 때 기본)
const DEFAULT_CONSULT_QUESTIONS = getConsultQuestions('반영구');

const getAfterGuide = rec => rec?.afterGuide || AFTER0[rec?.cat] || ["시술 후 당일에는 자극적인 관리와 과한 열감을 피해주세요.", "불편감이 오래 지속되면 샵으로 문의해주세요."].join('\n');
const TAGS=['VIP','단골','신규','민감성','주의'];
const TAG_CLR={'VIP':{bg:'#B89968',col:'white'},'단골':{bg:'#6B8F71',col:'white'},'신규':{bg:'#7B9EC1',col:'white'},'민감성':{bg:'#C4A882',col:'#3D2828'},'주의':{bg:'#D94343',col:'white'}};
const EMOJIS=['💆','💅','✨','🌸','🌿','💎','🪷','🌙','⭐','🔆','💊','🧴','🪄','🎀','🌺'];
const TODAY=new Date().toISOString().slice(0,10);
const mkCode=()=>Math.random().toString(36).substr(2,6).toUpperCase();
const mkOwnerCode=()=>('CL'+Math.random().toString(36).slice(2,8)).toUpperCase();
const mkId=()=>Date.now().toString(36)+Math.random().toString(36).substr(2,4);
const mkF=fields=>{const f={};fields.forEach(k=>f[k]='');return f;};
const fmt=n=>n?(n).toLocaleString('ko-KR')+'원':'-';
const cleanCode=v=>String(v||'').trim().toUpperCase().replace(/[^A-Z0-9가-힣_-]/g,'');
const cleanText=v=>String(v||'').trim();
const sameAnswer=(a,b)=>cleanText(a).toLowerCase().replace(/\s+/g,'')===cleanText(b).toLowerCase().replace(/\s+/g,'');
const SEC_QS=['좋아하는 음식은?','첫 번째 반려동물 이름은?','태어난 도시는?','초등학교 이름은?','기억에 남는 별명은?'];
const nowISO=()=>new Date().toISOString();

const DEMO_RECS=[
  {id:'r1',nm:'김민지',ph:'010-2341-5678',dt:'2026-05-20',cat:'헤어',sv:'컷 + 염색',fields:{'시술 종류':'컷 + 염색','사용 제품/약제':'웰라 컬러터치 7/3','컬러 코드':'Brown 7-3','펌 방식':'해당없음','특이사항':''},al:'',nt:'두피 자극 없음',hc:HC0['헤어'],nv:'2026-06-15',code:'A1B2C3',before:null,after:null,tags:['단골'],price:80000,updatedAt:nowISO()},
  {id:'r2',nm:'박지영',ph:'010-3456-7890',dt:'2026-05-15',cat:'피부',sv:'LED 진정 관리',fields:{'관리 프로그램':'LED 진정 + 수분','사용 기기':'LED 마스크','사용 앰플/제품':'히알루론 부스터','피부 타입':'복합성·민감','자극도':'낮음'},al:'센텔라 진정 앰플 A → 미세 발진',nt:'센텔라 계열 금지',hc:HC0['피부'],nv:'2026-05-22',code:'D4E5F6',before:null,after:null,tags:['민감성','주의'],price:60000,updatedAt:nowISO()},
];
const mkShop=(code,name,pw,recs=[],templates=[],extra={})=>({
  id:extra.id||mkId(),shopCode:cleanCode(code),name,pw,recs,templates,appointments:extra.appointments||[],customCats:[],hcTpl:{...HC0},afterTpl:{...AFTER0},
  setupDone:extra.setupDone??true,secQ:extra.secQ||SEC_QS[0],secA:extra.secA||'',loginFails:0,locked:false,resetFails:0,resetLocked:false,
  consultQuestions:DEFAULT_CONSULT_QUESTIONS,
  ...extra
});
const INIT_SHOPS=[mkShop('SAMPLE001','예시 샵','1234',DEMO_RECS,[],{setupDone:true,secQ:'좋아하는 음식은?',secA:'김치'})];

/* ── Firebase ── */
const firebaseConfig={
  apiKey:import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId:import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:import.meta.env.VITE_FIREBASE_APP_ID,
};
const firebaseReady=Object.values(firebaseConfig).every(Boolean);
let firebaseInitError=null;
let fbApp=null;
let db=null;
try{
  fbApp=firebaseReady?initializeApp(firebaseConfig):null;
  db=fbApp?getFirestore(fbApp):null;
}catch(e){
  firebaseInitError=e;
  fbApp=null;db=null;
}

// 컬렉션 경로 (단순화: 모든 데이터를 flat 컬렉션으로)
const COL_SHOPS      = 'careLinkShops';
const COL_RECORDS    = 'careLinkRecords';
const COL_PUBLIC     = 'careLinkPublicRecords';
const COL_CONSULTS   = 'careLinkConsults';
const COL_APP        = 'careLinkApp';       // 앱 전체 state

const shopRef    = code => db ? doc(db, COL_SHOPS,   cleanCode(code)) : null;
const recRef     = (shopCode, recId) => db ? doc(db, COL_RECORDS, `${cleanCode(shopCode)}_${String(recId)}`) : null;
const publicRef  = code => db ? doc(db, COL_PUBLIC,  String(code||'').toUpperCase()) : null;
const consultRef = id   => db ? doc(db, COL_CONSULTS, String(id||'')) : null;
const appStateRef= ()   => db ? doc(db, COL_APP,     'state') : null;

// Firestore 전체 컬렉션을 다 읽지 말고, 현재 샵 데이터만 읽도록 제한
const shopRecordsQuery = shopCode => query(collection(db, COL_RECORDS), where('shopCode','==',cleanCode(shopCode)));
const shopConsultsQuery = shopCode => query(collection(db, COL_CONSULTS), where('shopCode','==',cleanCode(shopCode)));
const publicRecordFallbackQuery = (shopCode, publicCode) =>
  query(collection(db, COL_RECORDS), where('shopCode','==',cleanCode(shopCode)), where('code','==',String(publicCode||'').toUpperCase()));

function requireCloud(){
  if(!firebaseReady) throw new Error('Firebase 환경변수가 비어있어요. Vercel/로컬 .env에 VITE_FIREBASE_* 값을 넣어야 합니다.');
  if(firebaseInitError) throw firebaseInitError;
  if(!db) throw new Error('Firebase가 초기화되지 않았어요.');
  return db;
}

function getAppBaseUrl(){
  // /?record=, /?consult= 형태로 고정해서 새로고침·모바일 공유 시에도 깨지지 않게 함
  const basePath = import.meta.env.BASE_URL || '/';
  return new URL(basePath, window.location.origin).toString();
}

/* ── 이미지 압축 ── */
function shrinkDataUrl(dataUrl,maxDim=1000,quality=.72){
  if(!dataUrl||!dataUrl.startsWith('data:image'))return Promise.resolve(dataUrl||'');
  return new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const scale=Math.min(1,maxDim/Math.max(img.width||1,img.height||1));
        const w=Math.max(1,Math.round(img.width*scale));
        const h=Math.max(1,Math.round(img.height*scale));
        const canvas=document.createElement('canvas');
        canvas.width=w;canvas.height=h;
        canvas.getContext('2d').drawImage(img,0,0,w,h);
        resolve(canvas.toDataURL('image/jpeg',quality));
      }catch(e){resolve('');}
    };
    img.onerror=()=>resolve('');
    img.src=dataUrl;
  });
}
function fileToDataUrl(file){
  return new Promise((resolve,reject)=>{
    const r=new FileReader();
    r.onload=async e=>{
      try{resolve(await shrinkDataUrl(String(e.target.result||''),560,.50));}
      catch(err){reject(err);}
    };
    r.onerror=reject;
    r.readAsDataURL(file);
  });
}

/* ── Cloud helpers ── */
async function saveShopToCloud(shop){
  if(!db)return;
  const ref=shopRef(shop.shopCode);
  if(!ref)return;
  const {recs,...meta}=shop;
  await setDoc(ref,{...meta,recCount:recs?.length||0,updatedAt:nowISO()},{merge:true});
}

async function saveRecToCloud(shopCode,rec){
  if(!db)return;
  const ref=recRef(shopCode,rec.id);
  if(!ref)return;
  // 사진은 용량 때문에 별도 압축 후 저장
  const before=await shrinkDataUrl(rec.before||'',640,.48);
  const after =await shrinkDataUrl(rec.after||'',640,.48);
  await setDoc(ref,{...rec,before,after,shopCode:cleanCode(shopCode),updatedAt:rec.updatedAt||nowISO()},{merge:true});
}

async function deleteRecFromCloud(shopCode,recId){
  if(!db)return;
  const ref=recRef(shopCode,recId);
  if(ref)await deleteDoc(ref).catch(()=>{});
}

async function savePublicRecord(shop,rec){
  if(!db||!rec?.code)return;
  const code=String(rec.code).toUpperCase();
  const ref=publicRef(code);
  if(!ref)return;
  const data={
    code,
    shopCode:shop.shopCode||'',
    shopName:shop.name||'고객 Care Link',
    nm:rec.nm||'',
    dt:rec.dt||'',
    cat:rec.cat||'',
    sv:rec.sv||'',
    afterGuide:getAfterGuide(rec),
    hc:rec.hc||'',
    nv:rec.nv||'',
    before:'',after:'',
    updatedAt:nowISO(),
  };
  await setDoc(ref,data,{merge:true});
  // 사진은 비동기로 업데이트
  if(rec.before||rec.after){
    const b=await shrinkDataUrl(rec.before||'',760,.55);
    const a=await shrinkDataUrl(rec.after||'',760,.55);
    await setDoc(ref,{before:b,after:a,updatedAt:nowISO()},{merge:true}).catch(()=>{});
  }
}

async function loadAllRecsForShop(shopCode){
  if(!db)return [];
  const snap=await getDocs(shopRecordsQuery(shopCode));
  return snap.docs.map(d=>({...d.data(),id:d.data().id||String(d.id).replace(cleanCode(shopCode)+'_','')}));
}

/* ── URL 파싱 ── */
const getParam = key => {
  if(typeof window==='undefined')return '';
  return new URLSearchParams(window.location.search).get(key)||'';
};
const getPublicCode   = ()=>String(getParam('record')||'').toUpperCase()||
  (window.location.pathname.match(/\/record\/([^/?#]+)/i)||[])[1]?.toUpperCase()||'';
const getConsultId    = ()=>String(getParam('consult')||'');
const getShopCodeParam= ()=>cleanCode(getParam('shop')||'');

/* ── b64 encode/decode ── */
const toB64=(obj)=>{try{return btoa(unescape(encodeURIComponent(JSON.stringify(obj))));}catch(e){return '';}}
const fromB64=(s)=>{try{return JSON.parse(decodeURIComponent(escape(atob(s))));}catch(e){return null;}}

/* ── UI Primitives ── */
const Btn=({onClick,bg,col='white',children,style={},disabled=false})=>(
  <button onClick={onClick} disabled={disabled} style={{background:disabled?'#ccc':bg,color:disabled?'#999':col,border:'none',borderRadius:9,padding:'9px 18px',fontWeight:700,cursor:disabled?'not-allowed':'pointer',fontFamily:'inherit',fontSize:13,...style}}>{children}</button>
);
const Inp=({value,onChange,placeholder,type='text',multiline,style={}})=>{
  const b={background:'white',border:`1px solid ${C.pk}`,borderRadius:8,padding:'9px 12px',fontFamily:'inherit',fontSize:13,color:C.td,outline:'none',width:'100%',boxSizing:'border-box',...style};
  return multiline?<textarea value={value} onChange={onChange} placeholder={placeholder} style={{...b,resize:'vertical',lineHeight:1.7}}/>:<input type={type} value={value} onChange={onChange} placeholder={placeholder} style={b}/>;
};
const PwInp=({value,onChange,placeholder,style={}})=>{
  const [show,setShow]=useState(false);
  return (
    <div style={{position:'relative',width:'100%'}}>
      <Inp type={show?'text':'password'} value={value} onChange={onChange} placeholder={placeholder} style={{paddingRight:44,...style}}/>
      <button type="button" onClick={()=>setShow(v=>!v)} style={{position:'absolute',right:9,top:'50%',transform:'translateY(-50%)',border:'none',background:'transparent',cursor:'pointer',fontSize:15,color:C.tm,padding:3}}>
        {show?'🙈':'👁️'}
      </button>
    </div>
  );
};
const Card=({children,style={},className='',...props})=><div className={className} {...props} style={{background:'white',borderRadius:16,padding:20,boxShadow:'0 2px 12px rgba(201,123,132,.1)',...style}}>{children}</div>;
const Lbl=({children,hl,style={}})=><div style={{fontSize:10,fontWeight:700,color:hl?C.p:C.tm,marginBottom:5,letterSpacing:'.05em',textTransform:'uppercase',...style}}>{children}</div>;
const Bdg=({children,bg,col})=><span style={{background:bg,color:col,fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:999,whiteSpace:'nowrap',flexShrink:0}}>{children}</span>;
const Toast=({msg})=><div style={{position:'fixed',bottom:24,left:'50%',transform:'translateX(-50%)',background:C.td,color:'white',padding:'11px 22px',borderRadius:999,fontSize:13,fontWeight:700,zIndex:9999,boxShadow:'0 6px 20px rgba(0,0,0,.3)',whiteSpace:'nowrap',pointerEvents:'none'}}>{msg}</div>;

function TopBar({shopNm,onBack,title,right}){
  return (
    <div className="cl-topbar" style={{background:'white',borderBottom:`1px solid ${C.pk}`,padding:'0 16px',position:'sticky',top:0,zIndex:1000,boxShadow:'0 1px 4px rgba(201,123,132,.08)'}}>
      <div className="cl-topbar-inner" style={{maxWidth:1100,margin:'0 auto',display:'flex',alignItems:'center',gap:10,minHeight:54,flexWrap:'wrap'}}>
        {onBack&&<Btn onClick={onBack} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,fontSize:12,padding:'6px 12px'}}>← 뒤로</Btn>}
        <span className="cl-brand" style={{fontFamily:'Georgia,serif',fontStyle:'italic',color:C.pd,fontSize:17,fontWeight:700}}>고객 Care Link</span>
        {shopNm&&<span className="cl-shop-badge" style={{background:C.pl,color:C.pd,fontSize:11,fontWeight:700,padding:'3px 10px',borderRadius:999}}>{shopNm}</span>}
        {title&&<span className="cl-topbar-title" style={{fontSize:13,fontWeight:700,color:C.td}}>{title}</span>}
        {right&&<div className="cl-topbar-actions" style={{marginLeft:'auto',display:'flex',gap:7,flexWrap:'wrap'}}>{right}</div>}
      </div>
    </div>
  );
}

function Confirm({msg,onOk,onCancel,okLabel='삭제',okBg}){
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(61,40,40,.5)',zIndex:300,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
      <Card style={{maxWidth:320,width:'100%',textAlign:'center'}}>
        <div style={{fontSize:32,marginBottom:10}}>⚠</div>
        <div style={{color:C.td,fontWeight:700,fontSize:15,marginBottom:6}}>확인이 필요합니다</div>
        <div style={{color:C.tm,fontSize:13,marginBottom:20,lineHeight:1.6}}>{msg}</div>
        <div style={{display:'flex',gap:10}}>
          <Btn onClick={onCancel} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,flex:1}}>취소</Btn>
          <Btn onClick={onOk} bg={okBg||C.al} style={{flex:1}}>{okLabel}</Btn>
        </div>
      </Card>
    </div>
  );
}

function PhotoSlot({value,onChange,label}){
  return (
    <div>
      <Lbl>{label}</Lbl>
      <label style={{display:'block',cursor:'pointer'}}>
        <input type="file" accept="image/*" style={{display:'none'}} onChange={onChange}/>
        <div style={{border:`2px dashed ${value?C.p:C.pk}`,borderRadius:12,aspectRatio:'1',overflow:'hidden',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',background:value?'transparent':C.cr,position:'relative'}}>
          {value?<img src={value} alt={label} style={{width:'100%',height:'100%',objectFit:'cover',position:'absolute',inset:0}}/>:<><div style={{fontSize:26,marginBottom:5}}>📷</div><div style={{fontSize:11,color:C.tm,fontWeight:700}}>{label}</div><div style={{fontSize:10,color:C.p,marginTop:4,fontWeight:700}}>클릭하여 업로드</div></>}
        </div>
      </label>
    </div>
  );
}

function CopyModal({text,onClose}){
  if(!text)return null;
  return <div style={{position:'fixed',inset:0,background:'rgba(61,40,40,.55)',zIndex:9999,display:'flex',alignItems:'center',justifyContent:'center',padding:18}}>
    <Card style={{width:'100%',maxWidth:420}}>
      <div style={{fontWeight:800,color:C.pd,fontSize:16,marginBottom:8}}>문구 직접 복사</div>
      <div style={{fontSize:12,color:C.tm,lineHeight:1.6,marginBottom:10}}>아래 내용을 길게 눌러 전체 복사 후 붙여넣어 주세요.</div>
      <textarea value={text} readOnly onFocus={e=>e.target.select()} style={{width:'100%',height:190,border:`1px solid ${C.pk}`,borderRadius:12,padding:12,fontSize:13,lineHeight:1.7,color:C.td,fontFamily:'inherit',resize:'none'}}/>
      <Btn onClick={onClose} bg={C.p} style={{width:'100%',marginTop:12}}>닫기</Btn>
    </Card>
  </div>;
}

/* ── 복사 헬퍼 ── */
async function copyText(text){
  const v=String(text||'').trim();
  if(!v)return false;
  try{
    if(navigator.clipboard&&window.isSecureContext){
      await navigator.clipboard.writeText(v);return true;
    }
  }catch(e){}
  try{
    const ta=document.createElement('textarea');
    ta.value=v;ta.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:.01;font-size:16px;z-index:99999';
    document.body.appendChild(ta);ta.focus();ta.select();ta.setSelectionRange(0,v.length);
    const ok=document.execCommand('copy');
    document.body.removeChild(ta);
    if(ok)return true;
  }catch(e){}
  return false;
}

/* ── 고객 케어링크 공개 뷰 ── */
function PublicCareView({shop,rec}){
  const ic=BASE_IC[rec.cat]||'✦';
  return (
    <div style={{minHeight:'100vh',background:C.cr,fontFamily:'inherit'}}>
      <div style={{background:`linear-gradient(135deg,${C.pd},${C.p})`,padding:'30px 18px 26px',textAlign:'center'}}>
        <div style={{fontSize:10,letterSpacing:'.28em',color:C.pl,marginBottom:8,fontWeight:700}}>CUSTOMER CARE LINK</div>
        <div style={{color:'white',fontFamily:'Georgia,serif',fontStyle:'italic',fontSize:28,fontWeight:700,marginBottom:6}}>{shop?.name||'고객 Care Link'}</div>
        <div style={{color:C.pl,fontSize:13}}>{rec.nm} 고객님 시술 안내</div>
      </div>
      <div style={{maxWidth:480,margin:'0 auto',padding:'18px 16px 36px'}}>
        <Card style={{marginBottom:14}}>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12}}>
            <div style={{width:42,height:42,borderRadius:14,background:C.pl,display:'flex',alignItems:'center',justifyContent:'center',fontSize:22}}>{ic}</div>
            <div style={{flex:1}}>
              <div style={{fontSize:18,fontWeight:800,color:C.td}}>{rec.sv}</div>
              <div style={{fontSize:12,color:C.tm,marginTop:2}}>{rec.cat} · {rec.dt}</div>
            </div>
          </div>
        </Card>
        {(rec.before||rec.after)&&<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
          {[['before','BEFORE'],['after','AFTER']].map(([key,label])=>(
            <div key={key} style={{borderRadius:14,aspectRatio:'1',overflow:'hidden',background:key==='before'?C.pl:`linear-gradient(135deg,${C.pd},${C.p})`,display:'flex',alignItems:'center',justifyContent:'center',position:'relative',color:key==='before'?C.pd:'white'}}>
              {rec[key]?<img src={rec[key]} alt={label} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover'}}/>:<b style={{fontSize:11,letterSpacing:'.2em'}}>{label}</b>}
              <span style={{position:'absolute',left:8,bottom:8,background:'rgba(0,0,0,.45)',color:'white',fontSize:10,fontWeight:700,padding:'3px 8px',borderRadius:999}}>{label}</span>
            </div>
          ))}
        </div>}
        {getAfterGuide(rec)&&<Card style={{marginBottom:14}}>
          <div style={{fontWeight:800,color:C.pd,fontSize:14,marginBottom:8}}>✨ 시술 후 안내</div>
          <div style={{fontSize:14,color:C.td,lineHeight:1.9,whiteSpace:'pre-line'}}>{getAfterGuide(rec)}</div>
        </Card>}
        {rec.hc&&<Card style={{marginBottom:14}}>
          <div style={{fontWeight:800,color:C.pd,fontSize:14,marginBottom:8}}>🤍 홈케어 안내</div>
          <div style={{fontSize:14,color:C.td,lineHeight:1.9,whiteSpace:'pre-line'}}>{rec.hc}</div>
        </Card>}
        {rec.nv&&<Card style={{background:C.pd,marginBottom:14}}>
          <div style={{color:C.pl,fontSize:10,fontWeight:800,letterSpacing:'.15em',marginBottom:4}}>다음 방문 권장일</div>
          <div style={{color:'white',fontSize:18,fontWeight:800}}>{rec.nv}</div>
        </Card>}
        <div style={{textAlign:'center',fontSize:11,color:C.tm,marginTop:18}}>궁금하신 점은 샵으로 편하게 문의해주세요.</div>
      </div>
    </div>
  );
}

/* ── 상담 폼 단일 질문 렌더러 ── */
function ConsultQuestion({q, answers, setAnswers}){
  // showIf 조건 체크
  if(q.showIf && answers[q.showIf.id] !== q.showIf.value) return null;

  const ic = BASE_IC[q._section]||null;
  const val = answers[q.id]||'';

  return (
    <div style={{marginBottom:12}}>
      {q._sectionHeader && (
        <div style={{display:'flex',alignItems:'center',gap:8,margin:'20px 0 10px',paddingBottom:8,borderBottom:`2px solid ${C.pk}`}}>
          {ic&&<span style={{fontSize:18}}>{ic}</span>}
          <span style={{fontWeight:800,color:C.pd,fontSize:14}}>{q._sectionHeader}</span>
        </div>
      )}
      <div style={{background:'white',borderRadius:14,padding:'14px 16px',boxShadow:'0 1px 6px rgba(201,123,132,.07)'}}>
        <div style={{fontWeight:700,color:C.td,fontSize:14,marginBottom:10,lineHeight:1.4}}>
          {q.label}
          {q.required&&<span style={{color:C.al,marginLeft:4,fontSize:12}}>*</span>}
        </div>
        {q.type==='text'&&(
          <Inp value={val} onChange={e=>setAnswers(p=>({...p,[q.id]:e.target.value}))} placeholder={q.placeholder||'입력해주세요'}/>
        )}
        {q.type==='textarea'&&(
          <Inp multiline value={val} onChange={e=>setAnswers(p=>({...p,[q.id]:e.target.value}))} placeholder={q.placeholder||'자유롭게 적어주세요'} style={{minHeight:72}}/>
        )}
        {q.type==='radio'&&(
          <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
            {(q.options||[]).map(opt=>{
              const on=val===opt;
              return (
                <label key={opt} onClick={()=>setAnswers(p=>({...p,[q.id]:opt}))} style={{display:'flex',alignItems:'center',gap:7,cursor:'pointer',background:on?C.pk:'#FAFAFA',border:`1.5px solid ${on?C.p:C.pk}`,borderRadius:10,padding:'9px 14px',flex:'1 1 auto',minWidth:'calc(50% - 4px)',justifyContent:'center'}}>
                  <span style={{width:16,height:16,borderRadius:'50%',border:`2px solid ${on?C.p:'#ccc'}`,background:on?C.p:'white',flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center'}}>
                    {on&&<span style={{width:6,height:6,borderRadius:'50%',background:'white',display:'block'}}/>}
                  </span>
                  <span style={{fontSize:13,fontWeight:on?700:400,color:on?C.pd:C.tm,lineHeight:1.3}}>{opt}</span>
                </label>
              );
            })}
          </div>
        )}
        {q.type==='agree'&&(
          <label onClick={()=>setAnswers(p=>({...p,[q.id]:p[q.id]?'':'동의'}))} style={{display:'flex',alignItems:'flex-start',gap:12,cursor:'pointer',background:val?'rgba(201,123,132,.06)':'#FAFAFA',borderRadius:12,padding:14,border:`1.5px solid ${val?C.p:C.pk}`}}>
            <span style={{width:22,height:22,borderRadius:6,border:`2px solid ${val?C.p:'#ccc'}`,background:val?C.p:'white',flexShrink:0,marginTop:1,display:'flex',alignItems:'center',justifyContent:'center'}}>
              {val&&<span style={{color:'white',fontSize:14,lineHeight:1}}>✓</span>}
            </span>
            <span style={{fontSize:13,color:C.td,lineHeight:1.6,fontWeight:val?700:400}}>{q.label}</span>
          </label>
        )}
      </div>
    </div>
  );
}

/* ── 사전 상담 고객 작성 뷰 ── */
function ConsultFormView({consultId}){
  const [consult,setConsult]=useState(null);
  const [loading,setLoading]=useState(true);
  const [answers,setAnswers]=useState({});
  const [submitted,setSubmitted]=useState(false);
  const [submitting,setSubmitting]=useState(false);
  const [err,setErr]=useState('');

  useEffect(()=>{
    if(!consultId){setLoading(false);return;}
    async function load(){
      try{
        if(db){
          const snap=await getDoc(consultRef(consultId));
          if(snap.exists()){
            const data=snap.data()||{};
            if(data.submitted){setSubmitted(true);setLoading(false);return;}
            setConsult(data);
            // 분야 기반으로 질문 재구성 (저장된 cat 우선, 없으면 questions 필드 사용)
            const qs = data.cat
              ? getConsultQuestions(data.cat)
              : (data.questions||DEFAULT_CONSULT_QUESTIONS);
            const init={};
            qs.forEach(q=>{init[q.id]='';});
            setAnswers(init);
          }
        }
      }catch(e){setErr('상담 폼을 불러오지 못했어요.');}
      setLoading(false);
    }
    load();
  },[consultId]);

  // 표시할 질문 배열 (분야 기반 재구성 + 섹션 헤더 주입)
  const qs = useMemo(()=>{
    if(!consult) return DEFAULT_CONSULT_QUESTIONS;
    const base = consult.cat
      ? getConsultQuestions(consult.cat)
      : (consult.questions||DEFAULT_CONSULT_QUESTIONS);
    // 섹션 헤더 주입
    const catQIds = new Set((CAT_QUESTIONS[consult.cat]||[]).map(q=>q.id));
    return base.map((q,i)=>{
      const copy={...q};
      if(i===0) copy._sectionHeader='기본 정보';
      if(catQIds.has(q.id) && (i===0 || !catQIds.has(base[i-1]?.id))) {
        copy._sectionHeader = `${consult.cat} 시술 관련`;
        copy._section = consult.cat;
      }
      if(q.type==='agree') copy._sectionHeader='동의';
      return copy;
    });
  },[consult]);

  async function handleSubmit(){
    setErr('');
    for(const q of qs){
      if(!q.showIf || answers[q.showIf.id]===q.showIf.value){
        if(q.required&&!answers[q.id]){
          setErr(`'${q.label}' 항목을 선택 또는 입력해주세요.`);
          window.scrollTo({top:0,behavior:'smooth'});
          return;
        }
      }
    }
    setSubmitting(true);
    try{
      if(db){
        await setDoc(consultRef(consultId),{answers,submitted:true,submittedAt:nowISO()},{merge:true});
      }
      setSubmitted(true);
    }catch(e){setErr('제출 중 오류가 발생했어요. 다시 시도해주세요.');}
    setSubmitting(false);
  }

  if(loading) return <div style={{minHeight:'100vh',background:C.cr,display:'flex',alignItems:'center',justifyContent:'center',color:C.tm,fontWeight:700}}>불러오는 중...</div>;

  if(submitted) return (
    <div style={{minHeight:'100vh',background:C.cr,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
      <Card style={{maxWidth:400,textAlign:'center'}}>
        <div style={{fontSize:56,marginBottom:12}}>✅</div>
        <div style={{fontWeight:800,color:C.pd,fontSize:20,marginBottom:8}}>상담지 제출 완료</div>
        <div style={{fontSize:14,color:C.tm,lineHeight:1.8}}>제출해 주셔서 감사합니다.<br/>방문 시 원장님이 확인할게요 💌</div>
      </Card>
    </div>
  );

  if(!consult) return (
    <div style={{minHeight:'100vh',background:C.cr,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
      <Card style={{maxWidth:400,textAlign:'center'}}>
        <div style={{fontSize:40,marginBottom:10}}>📋</div>
        <div style={{fontWeight:800,color:C.pd,fontSize:18,marginBottom:8}}>상담 폼을 찾을 수 없어요</div>
        <div style={{fontSize:13,color:C.tm}}>링크가 올바른지 확인하거나 샵에 문의해주세요.</div>
      </Card>
    </div>
  );

  const shopName=consult?.shopName||'고객 Care Link';
  const catIc=BASE_IC[consult?.cat]||'📋';
  const totalRequired=qs.filter(q=>q.required&&(!q.showIf||answers[q.showIf.id]===q.showIf.value)).length;
  const answeredRequired=qs.filter(q=>q.required&&(!q.showIf||answers[q.showIf.id]===q.showIf.value)&&answers[q.id]).length;
  const progress=totalRequired>0?Math.round((answeredRequired/totalRequired)*100):0;

  return (
    <div style={{minHeight:'100vh',background:'#F7F0EE',fontFamily:'inherit'}}>
      {/* 헤더 */}
      <div style={{background:`linear-gradient(135deg,${C.pd},${C.p})`,padding:'28px 18px 24px',textAlign:'center'}}>
        <div style={{fontSize:10,letterSpacing:'.28em',color:C.pl,marginBottom:8,fontWeight:700}}>사전 상담 동의서</div>
        <div style={{color:'white',fontFamily:'Georgia,serif',fontStyle:'italic',fontSize:24,fontWeight:700,marginBottom:6}}>{shopName}</div>
        {consult?.cat&&(
          <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(255,255,255,.2)',borderRadius:999,padding:'5px 14px',marginBottom:4}}>
            <span style={{fontSize:16}}>{catIc}</span>
            <span style={{color:'white',fontSize:13,fontWeight:700}}>{consult.cat} 시술 상담</span>
          </div>
        )}
        {consult?.service&&<div style={{color:C.pl,fontSize:12,marginTop:4}}>{consult.service}</div>}
      </div>

      {/* 진행률 바 */}
      <div style={{background:'white',padding:'10px 16px',borderBottom:`1px solid ${C.pk}`}}>
        <div style={{maxWidth:520,margin:'0 auto'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:5}}>
            <span style={{fontSize:11,color:C.tm,fontWeight:700}}>작성 진행률</span>
            <span style={{fontSize:11,color:C.p,fontWeight:800}}>{progress}%</span>
          </div>
          <div style={{height:6,background:C.pk,borderRadius:999,overflow:'hidden'}}>
            <div style={{height:'100%',width:`${progress}%`,background:`linear-gradient(90deg,${C.pd},${C.p})`,borderRadius:999,transition:'width .3s'}}/>
          </div>
        </div>
      </div>

      <div style={{maxWidth:520,margin:'0 auto',padding:'16px 14px 40px'}}>
        {/* 안내 메모 */}
        {consult?.memo&&(
          <div style={{background:'white',borderRadius:14,padding:'12px 16px',marginBottom:14,borderLeft:`4px solid ${C.go}`,boxShadow:'0 1px 6px rgba(201,123,132,.07)'}}>
            <div style={{fontSize:11,color:C.go,fontWeight:800,marginBottom:4}}>원장님 안내</div>
            <div style={{fontSize:13,color:C.td,lineHeight:1.7,whiteSpace:'pre-line'}}>{consult.memo}</div>
          </div>
        )}

        {/* 오류 메시지 */}
        {err&&(
          <div style={{background:'rgba(217,67,67,.08)',border:`1px solid ${C.al}`,borderRadius:12,padding:'10px 14px',marginBottom:12,fontSize:13,color:C.al,fontWeight:700,display:'flex',alignItems:'center',gap:8}}>
            <span>⚠</span>{err}
          </div>
        )}

        {/* 질문 목록 */}
        {qs.map(q=>(
          <ConsultQuestion key={q.id} q={q} answers={answers} setAnswers={setAnswers}/>
        ))}

        {/* 제출 버튼 */}
        <div style={{marginTop:8}}>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            style={{width:'100%',padding:'15px',fontSize:16,fontWeight:800,background:submitting?'#ccc':`linear-gradient(135deg,${C.pd},${C.p})`,color:'white',border:'none',borderRadius:14,cursor:submitting?'not-allowed':'pointer',fontFamily:'inherit',boxShadow:'0 4px 14px rgba(139,90,96,.3)',letterSpacing:'.02em'}}
          >
            {submitting?'제출 중...' : '📨 상담지 제출하기'}
          </button>
          <div style={{textAlign:'center',fontSize:11,color:C.tm,marginTop:10,lineHeight:1.6}}>
            입력하신 정보는 시술 상담 목적으로만 사용됩니다.
          </div>
        </div>
      </div>
    </div>
  );
}

function PublicNotFound(){
  return <div style={{minHeight:'100vh',background:C.cr,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}><Card style={{maxWidth:360,textAlign:'center'}}><div style={{fontSize:34,marginBottom:10}}>🔗</div><div style={{fontWeight:800,color:C.td,fontSize:16,marginBottom:6}}>링크를 찾을 수 없어요</div><div style={{fontSize:13,color:C.tm,lineHeight:1.7}}>링크가 만료됐거나 저장에 실패했을 수 있어요.<br/>샵에 다시 문의해주세요.</div></Card></div>;
}

/* ── 월 유틸 ── */
function monthStart(dateStr){return String(dateStr||TODAY).slice(0,7)+'-01';}
function addMonths(dateStr,diff){const d=new Date(monthStart(dateStr));d.setMonth(d.getMonth()+diff);return d.toISOString().slice(0,10);}
function monthDays(dateStr){
  const start=new Date(monthStart(dateStr));
  const first=start.getDay();
  const last=new Date(start.getFullYear(),start.getMonth()+1,0).getDate();
  const arr=[];
  for(let i=0;i<first;i++)arr.push(null);
  for(let d=1;d<=last;d++)arr.push(`${start.getFullYear()}-${String(start.getMonth()+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`);
  while(arr.length%7)arr.push(null);
  return arr;
}
const APPT_STATUS={scheduled:'방문 예정',visited:'방문 완료',cancelled:'취소'};

/* ══════════════════════════════════════════
   Error Boundary
══════════════════════════════════════════ */
class CareLinkErrorBoundary extends Component{
  constructor(props){super(props);this.state={err:null};}
  static getDerivedStateFromError(err){return {err};}
  componentDidCatch(err,info){console.error('CareLink 오류',err,info);}
  render(){
    if(this.state.err){
      return (
        <div style={{minHeight:'100vh',background:'#FAF3F0',display:'flex',alignItems:'center',justifyContent:'center',padding:18,fontFamily:'inherit'}}>
          <div style={{background:'white',border:'2px solid #D94343',borderRadius:18,padding:20,maxWidth:520,width:'100%'}}>
            <div style={{fontWeight:900,color:'#D94343',fontSize:18,marginBottom:8}}>화면 오류</div>
            <div style={{fontSize:13,color:'#7A5C5C',lineHeight:1.7,whiteSpace:'pre-wrap',marginBottom:12}}>{this.state.err?.message||String(this.state.err)}</div>
            <button onClick={()=>{localStorage.clear();window.location.href='/';}} style={{background:'#C97B84',color:'white',border:'none',borderRadius:10,padding:'10px 14px',fontWeight:800,cursor:'pointer'}}>첫 화면으로</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ══════════════════════════════════════════
   AppCore
══════════════════════════════════════════ */
function AppCore(){
  /* ── 모바일 스타일 주입 ── */
  useEffect(()=>{
    let vp=document.querySelector('meta[name="viewport"]');
    if(!vp){vp=document.createElement('meta');vp.setAttribute('name','viewport');document.head.appendChild(vp);}
    vp.setAttribute('content','width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover');
    if(document.getElementById('cl-style'))return;
    const st=document.createElement('style');
    st.id='cl-style';
    st.textContent=`
      *{box-sizing:border-box}
      html,body,#root{width:100%;max-width:100%;overflow-x:hidden}
      body{margin:0;background:#FAF3F0;-webkit-text-size-adjust:100%;font-family:system-ui,-apple-system,sans-serif}
      @media(max-width:720px){
        body{overflow-x:hidden!important}
        input,textarea,select{font-size:14px!important;line-height:1.25!important;padding:8px 10px!important;min-height:38px!important;border-radius:10px!important}
        input[type="date"],input[type="time"]{font-size:13px!important;height:40px!important;-webkit-appearance:none;appearance:none;background:#fff!important;width:100%!important}
        button{font-size:12px!important}
        .cl-topbar{display:block!important;position:sticky!important;top:0!important;z-index:1000!important;width:100%!important;padding:calc(env(safe-area-inset-top,0px)+8px) 10px 8px!important;background:rgba(255,255,255,.98)!important;border-bottom:1px solid #F1D8D3!important;box-shadow:0 4px 18px rgba(139,90,96,.10)!important;backdrop-filter:blur(10px)!important}
        .cl-topbar-inner{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:6px!important;padding:0!important}
        .cl-brand{font-size:16px!important;white-space:nowrap!important;flex:1 1 auto!important}
        .cl-shop-badge{font-size:10px!important;max-width:120px!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}
        .cl-topbar-title{font-size:12px!important;width:100%!important;display:block!important;color:#3D2828!important}
        .cl-topbar-actions{width:100%!important;display:flex!important;flex-wrap:nowrap!important;gap:6px!important;margin-left:0!important;overflow-x:auto!important;-webkit-overflow-scrolling:touch!important;scrollbar-width:none!important;padding-top:4px!important}
        .cl-topbar-actions::-webkit-scrollbar{display:none!important}
        .cl-topbar-actions button{flex:0 0 auto!important;white-space:nowrap!important;font-size:11px!important;padding:8px 10px!important;border-radius:999px!important;min-height:34px!important}
        .mobile-page{padding:10px 8px 96px!important;width:100%!important;overflow-x:hidden!important}
        .mobile-two{grid-template-columns:1fr!important}
        .mobile-tabs{display:flex!important;gap:6px!important;overflow-x:auto!important;flex-wrap:nowrap!important;-webkit-overflow-scrolling:touch!important;scrollbar-width:none!important;padding-bottom:5px!important;margin-bottom:12px!important}
        .mobile-tabs::-webkit-scrollbar{display:none}
        .mobile-tabs button{flex:0 0 auto!important}
        .dash-main-tabs{position:fixed!important;left:0!important;right:0!important;bottom:0!important;z-index:2500!important;background:rgba(255,255,255,.98)!important;border-top:1px solid #F1D8D3!important;box-shadow:0 -5px 18px rgba(139,90,96,.12)!important;margin:0!important;padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px)) 10px!important;justify-content:flex-start!important;backdrop-filter:blur(10px)!important}
        .dash-sub-tabs{position:static!important;background:transparent!important;margin:0 0 12px 0!important;box-shadow:none!important;border:0!important}
        .mobile-filter-row{display:grid!important;grid-template-columns:1fr!important;gap:9px!important}
        .mobile-date-row{display:grid!important;grid-template-columns:minmax(0,1fr) 18px minmax(0,1fr)!important;gap:6px!important;align-items:center!important}
      }
    `;
    document.head.appendChild(st);
  },[]);

  /* ── state ── */
  const [shops,setShopsRaw]=useState(INIT_SHOPS);
  const [curId,setCurId]=useState(null);
  const [scr,setScr]=useState('login');
  const [authScr,setAuthScr]=useState('login');
  const [lf,setLf]=useState({code:'',pw:''});
  const [adminOpen,setAdminOpen]=useState(false);
  const [adminMode,setAdminMode]=useState(false);
  const [adminTry,setAdminTry]=useState('');
  const [adminPin,setAdminPin]=useState(()=>localStorage.getItem('cl_admin_pin')||'0000');
  const [adminPinForm,setAdminPinForm]=useState({old:'',next:'',next2:''});
  const [ownerForm,setOwnerForm]=useState({code:'',name:'',pw:'',pw2:''});
  const [deleteShopBusy,setDeleteShopBusy]=useState(null);
  const [ownerPwForm,setOwnerPwForm]=useState({old:'',next:'',next2:''});
  const [forgot,setForgot]=useState({step:1,code:'',answer:'',pw:'',pw2:'',shopId:null});
  const [setup,setSetup]=useState({name:'',pw:'',pw2:'',secQ:SEC_QS[0],secA:''});
  const [dotN,setDotN]=useState(0);
  const dotTimer=useRef(null);
  const [dataReady,setDataReady]=useState(false);
  const latestShops=useRef(shops);
  const latestPin=useRef(adminPin);

  // 상담 관련
  const [consultList,setConsultList]=useState([]);
  const [consultForm,setConsultForm]=useState({nm:'',service:'',cat:'반영구',memo:''});

  // 대시보드
  const [sel,setSel]=useState(null);
  const [selCust,setSelCust]=useState(null);
  const [form,setForm]=useState(null);
  const [editId,setEditId]=useState(null);
  const [q,setQ]=useState('');
  const [fcat,setFcat]=useState('전체');
  const [ftag,setFtag]=useState('전체');
  const [sortBy,setSortBy]=useState('dt_desc');
  const [dateFrom,setDateFrom]=useState('');
  const [dateTo,setDateTo]=useState('');
  const [dashTab,setDashTab]=useState('list');
  const [scheduleMode,setScheduleMode]=useState('calendar');
  const [schedDate,setSchedDate]=useState(TODAY);
  const [schedMonth,setSchedMonth]=useState(TODAY);
  const [apptForm,setApptForm]=useState({id:null,nm:'',ph:'',date:TODAY,time:'10:00',service:'',memo:'',status:'scheduled'});
  const [sCat,setSCat]=useState('헤어');
  const [toast,setToast]=useState('');
  const [copyBox,setCopyBox]=useState('');
  const [delId,setDelId]=useState(null);
  const [delTplId,setDelTplId]=useState(null);
  const [showTpl,setShowTpl]=useState(false);
  const [newTpl,setNewTpl]=useState({name:'',cat:'헤어'});
  const [savingTpl,setSavingTpl]=useState(false);
  const [newCat,setNewCat]=useState({name:'',icon:'✨'});
  const [delCatNm,setDelCatNm]=useState(null);
  const [resetCfm,setResetCfm]=useState(false);
  const [logoutCfm,setLogoutCfm]=useState(false);
  const [cloudStatus,setCloudStatus]=useState(firebaseReady?'준비됨':'환경변수 없음');

  /* ── 공개 URL 감지 ── */
  const [publicCode]=useState(()=>getPublicCode());
  const [consultIdParam]=useState(()=>getConsultId());
  const shopCodeParam=getShopCodeParam();

  const shop=useMemo(()=>shops.find(s=>s.id===curId),[shops,curId]);
  const upd=fn=>persist(p=>p.map(s=>s.id===curId?fn(s):s));

  const allCats=useMemo(()=>[...BASE_CATS,...(shop?.customCats||[]).map(c=>c.name)],[shop?.customCats]);
  const allIC=useMemo(()=>({...BASE_IC,...Object.fromEntries((shop?.customCats||[]).map(c=>[c.name,c.icon]))}),[shop?.customCats]);
  const allFields=useMemo(()=>({...BASE_FIELDS,...Object.fromEntries((shop?.customCats||[]).map(c=>[c.name,['시술 종류','사용 제품','시술 내용','유지 기간','특이사항']]))}),[shop?.customCats]);
  const allPROD=useMemo(()=>({...BASE_PROD,...Object.fromEntries((shop?.customCats||[]).map(c=>[c.name,'사용 제품']))}),[shop?.customCats]);
  const allHC=useMemo(()=>({...(shop?.hcTpl||HC0)}),[shop?.hcTpl]);
  const allAfter=useMemo(()=>({...(shop?.afterTpl||AFTER0)}),[shop?.afterTpl]);

  const showT=msg=>{setToast(msg);setTimeout(()=>setToast(''),2800);};

  /* ── persist ── */
  function persist(updater){
    const next=typeof updater==='function'?updater(latestShops.current):updater;
    latestShops.current=next;
    setShopsRaw(next);
    try{localStorage.setItem('cl_shops',JSON.stringify({shops:next,adminPin:latestPin.current,ts:nowISO()}));}catch(e){}
    // 샵 메타 클라우드 저장 (기록 제외)
    if(db) next.forEach(sh=>{saveShopToCloud(sh).catch(e=>setCloudStatus('샵 설정 저장 실패 ❌ - '+e.message));});
    else setCloudStatus('Firebase 연결 없음 - 이 기기에만 저장됨');
  }

  /* ── 초기 데이터 로드 ── */
  useEffect(()=>{
    let alive=true;
    async function load(){
      // 1. 로컬 복원
      try{
        const saved=localStorage.getItem('cl_shops');
        if(saved){
          const {shops:ls,adminPin:lp}=JSON.parse(saved)||{};
          if(Array.isArray(ls)){latestShops.current=ls;setShopsRaw(ls);}
          if(lp){latestPin.current=lp;setAdminPin(lp);}
        }
      }catch(e){}

      if(!db){setDataReady(true);return;}

      // 2. Firestore에서 샵 목록 로드
      try{
        const snap=await getDocs(collection(db,COL_SHOPS));
        const cloudShops=snap.docs.map(d=>({...d.data(),shopCode:cleanCode(d.data().shopCode||d.id)}));
        if(cloudShops.length&&alive){
          // 로컬+클라우드 머지
          const map=new Map();
          latestShops.current.forEach(s=>map.set(cleanCode(s.shopCode),s));
          cloudShops.forEach(cs=>{
            const key=cleanCode(cs.shopCode);
            const local=map.get(key)||{};
            const lt=Date.parse(local.updatedAt||0)||0;
            const ct=Date.parse(cs.updatedAt||0)||0;
            map.set(key,ct>=lt?{...local,...cs,recs:local.recs||[]}:{...cs,...local,recs:local.recs||[]});
          });
          const merged=[...map.values()];
          latestShops.current=merged;
          if(alive)setShopsRaw(merged);
        }
      }catch(e){console.warn('shop load failed',e);}

      // 3. 세션 복원
      const savedCode=cleanCode(localStorage.getItem('cl_session_code')||'');
      if(savedCode&&alive){
        const found=latestShops.current.find(s=>cleanCode(s.shopCode)===savedCode);
        if(found){
          // 기록 로드
          const recs=await loadAllRecsForShop(savedCode).catch(()=>[]);
          const merged={...found,recs:mergeRecs(found.recs||[],recs)};
          latestShops.current=latestShops.current.map(s=>cleanCode(s.shopCode)===savedCode?merged:s);
          if(alive){setShopsRaw([...latestShops.current]);setCurId(found.id);setScr('dash');}
        }
      }

      if(alive)setDataReady(true);
    }
    load();
    return()=>{alive=false;};
  },[]);

  /* ── 실시간 기록 동기화 (현재 로그인한 샵만) ── */
  useEffect(()=>{
    if(!db||!curId||!shop?.shopCode||publicCode||consultIdParam)return;
    // 현재 로그인한 샵 문서만 실시간 감시
    const unsubShop=onSnapshot(shopRef(shop.shopCode),(snap)=>{
      if(!snap.exists())return;
      const remote=snap.data()||{};
      latestShops.current=latestShops.current.map(s=>s.id===curId?{...s,...remote,recs:s.recs||[]}:s);
      setShopsRaw([...latestShops.current]);
      try{localStorage.setItem('cl_shops',JSON.stringify({shops:latestShops.current,adminPin:latestPin.current,ts:nowISO()}));}catch(e){}
    },e=>console.warn('shop sync failed',e));

    // 전체 기록 컬렉션을 다 읽지 않고 shopCode가 같은 기록만 실시간 감시
    const unsubRecs=onSnapshot(shopRecordsQuery(shop.shopCode),(snap)=>{
      const cloudRecs=snap.docs
        .map(d=>({...d.data(),id:d.data().id||String(d.id).replace(cleanCode(shop.shopCode)+'_','')}));
      latestShops.current=latestShops.current.map(s=>{
        if(s.id!==curId)return s;
        return {...s,recs:mergeRecs([],cloudRecs)};
      });
      setShopsRaw([...latestShops.current]);
      try{localStorage.setItem('cl_shops',JSON.stringify({shops:latestShops.current,adminPin:latestPin.current,ts:nowISO()}));}catch(e){}
      setCloudStatus('실시간 동기화됨 ✅');
    },e=>{
      console.warn('records sync failed',e);
      setCloudStatus('기록 동기화 실패 ❌ - '+e.message);
    });

    return()=>{unsubShop();unsubRecs();};
  },[curId,shop?.shopCode,publicCode,consultIdParam]);

  /* ── 상담 목록 로드 ── */
  useEffect(()=>{
    if(!db||!curId||!shop?.shopCode||publicCode||consultIdParam)return;
    const unsub=onSnapshot(shopConsultsQuery(shop.shopCode),(snap)=>{
      const list=snap.docs
        .map(d=>({id:d.id,...d.data()}))
        .sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
      setConsultList(list);
    },e=>{
      console.warn('consult sync failed',e);
      setCloudStatus('상담 동기화 실패 ❌ - '+e.message);
    });
    return()=>unsub();
  },[curId,shop?.shopCode,publicCode,consultIdParam]);

  /* ── 기록 머지 헬퍼 ── */
  function mergeRecs(local=[],cloud=[]){
    const map=new Map();
    local.forEach(r=>{if(r?.id)map.set(String(r.id),r);});
    cloud.forEach(r=>{
      if(!r?.id)return;
      const id=String(r.id);
      const prev=map.get(id);
      const ct=Date.parse(r.updatedAt||0)||0;
      const lt=Date.parse(prev?.updatedAt||0)||0;
      if(!prev||ct>=lt){
        const merged={...r};
        if(!merged.before&&prev?.before)merged.before=prev.before;
        if(!merged.after&&prev?.after)merged.after=prev.after;
        map.set(id,merged);
      }
    });
    return [...map.values()].sort((a,b)=>String(b.dt||'').localeCompare(String(a.dt||'')));
  }

  /* ── 공개 기록 로드 ── */
  const [publicRec,setPublicRec]=useState(null);
  const [publicChecked,setPublicChecked]=useState(false);
  useEffect(()=>{
    if(!publicCode){setPublicChecked(true);return;}
    async function load(){
      // 1. 로컬에서 찾기
      for(const s of latestShops.current){
        const r=(s.recs||[]).find(x=>String(x.code||'').toUpperCase()===publicCode);
        if(r){setPublicRec({shop:s,rec:r});setPublicChecked(true);return;}
      }
      // 2. Firestore 공개 컬렉션에서 찾기
      if(db){
        try{
          const snap=await getDoc(publicRef(publicCode));
          if(snap.exists()){
            setPublicRec({shop:{name:snap.data()?.shopName||'고객 Care Link'},rec:snap.data()});
            setPublicChecked(true);return;
          }
        }catch(e){console.warn('public record load failed',e);}

        // 3. 공개 컬렉션 저장이 누락됐어도 shop 파라미터가 있으면 원본 기록에서 복구
        if(shopCodeParam){
          try{
            const rs=await getDocs(publicRecordFallbackQuery(shopCodeParam,publicCode));
            if(!rs.empty){
              const rec={...rs.docs[0].data(),id:rs.docs[0].id};
              let shopName='고객 Care Link';
              try{
                const ss=await getDoc(shopRef(shopCodeParam));
                if(ss.exists())shopName=ss.data()?.name||shopName;
              }catch(e){}
              setPublicRec({shop:{name:shopName},rec});
              // 다음 접속부터 바로 열리게 공개 문서도 복구 저장
              setDoc(publicRef(publicCode),{
                code:publicCode,shopCode:shopCodeParam,shopName,
                nm:rec.nm||'',dt:rec.dt||'',cat:rec.cat||'',sv:rec.sv||'',
                afterGuide:getAfterGuide(rec),hc:rec.hc||'',nv:rec.nv||'',
                before:rec.before||'',after:rec.after||'',updatedAt:nowISO(),
              },{merge:true}).catch(()=>{});
              setPublicChecked(true);return;
            }
          }catch(e){console.warn('fallback public record load failed',e);}
        }
      }
      setPublicChecked(true);
    }
    load();
  },[publicCode]);

  /* ── URL 헬퍼 ── */
  function makeCareLink(code,kind='care'){
    const url=new URL(getAppBaseUrl());
    url.searchParams.set('record',String(code||'').toUpperCase());
    url.searchParams.set('type',kind==='reminder'?'revisit':'care');
    if(shop?.shopCode)url.searchParams.set('shop',cleanCode(shop.shopCode));
    return url.toString();
  }
  function makeConsultLink(consultId){
    const url=new URL(getAppBaseUrl());
    url.searchParams.set('consult',String(consultId||''));
    if(shop?.shopCode)url.searchParams.set('shop',cleanCode(shop.shopCode));
    return url.toString();
  }
  function makeCareMsg(rec,kind='care'){
    const link=makeCareLink(rec?.code,kind);
    if(kind==='reminder')return `안녕하세요, ${rec?.nm||''} 고객님 😊\n재방문 권장일이 다가왔어요.\n아래 링크에서 지난 시술 안내와 홈케어 내용을 확인해 주세요 🔗\n\n${link}\n\n편하신 일정으로 문의 주세요 💌`;
    return `안녕하세요, ${rec?.nm||''} 고객님 😊\n${rec?.sv||''} 시술 후 케어 안내를 보내드립니다.\n아래 링크에서 시술 후 안내, 시술 사진, 홈케어 방법을 확인해 주세요 🔗\n\n${link}\n\n궁금하신 점은 언제든지 연락 주세요 💌`;
  }
  function makeConsultMsg(consultId,nm,service){
    const link=makeConsultLink(consultId);
    return `안녕하세요, ${nm||'고객님'} 😊\n${shop?.name||''}에서 사전 상담 동의서 링크를 보내드립니다.\n방문 전에 아래 링크에서 미리 작성해 주시면 감사하겠습니다 🔗\n\n${link}\n\n✨ 시술: ${service||''}\n\n궁금하신 점은 편하게 문의해 주세요 💌`;
  }

  async function sendCareLink(rec,kind='care'){
    if(!rec?.code){showT('먼저 기록을 저장해주세요');return;}
    const msg=makeCareMsg(rec,kind);
    const copyOk=await copyText(msg);
    if(!copyOk)setCopyBox(msg);
    else showT('✅ 안내 문구 복사 완료! 붙여넣기 하세요');
    // 백그라운드 저장
    savePublicRecord(shop,rec).catch(()=>{});
  }

  /* ── 로그인 ── */
  async function doLogin(){
    const code=cleanCode(lf.code);
    if(!code||!lf.pw.trim()){showT('코드와 비밀번호를 입력하세요');return;}
    let found=latestShops.current.find(s=>cleanCode(s.shopCode)===code);
    if(!found&&db){
      try{const snap=await getDoc(shopRef(code));if(snap?.exists()){found=snap.data();persist(p=>[...p,found]);}}catch(e){}
    }
    if(!found){showT('등록되지 않은 코드입니다');return;}
    if(found.locked){showT('계정이 잠겼어요. 관리자에게 문의해주세요');return;}
    if(found.pw!==lf.pw.trim()){
      const fail=(found.loginFails||0)+1;
      const next={...found,loginFails:fail,locked:fail>=5};
      persist(p=>p.map(s=>s.id===found.id?next:s));
      if(db)saveShopToCloud(next).catch(()=>{});
      showT(fail>=5?'5회 틀려 잠겼어요':'비밀번호가 틀렸어요');
      return;
    }
    // 기록 로드
    const recs=await loadAllRecsForShop(code).catch(()=>[]);
    const logged={...found,loginFails:0,locked:false,recs:mergeRecs(found.recs||[],recs),consultQuestions:found.consultQuestions||DEFAULT_CONSULT_QUESTIONS};
    persist(p=>p.map(s=>cleanCode(s.shopCode)===code?logged:s));
    try{localStorage.setItem('cl_session_code',cleanCode(logged.shopCode));}catch(e){}
    setCurId(logged.id);setScr('dash');setLf({code:'',pw:''});
  }

  function doLogout(){
    try{localStorage.removeItem('cl_session_code');}catch(e){}
    setCurId(null);setScr('login');setLogoutCfm(false);setSel(null);setForm(null);setEditId(null);setAdminMode(false);
  }

  /* ── 관리자 ── */
  function clickHiddenDot(){
    clearTimeout(dotTimer.current);
    const n=dotN+1;
    if(n>=5){setDotN(0);setAdminOpen(true);}else{setDotN(n);dotTimer.current=setTimeout(()=>setDotN(0),3500);}
  }
  function doAdminLogin(){
    if(adminTry!==adminPin){showT('관리자 비밀번호가 틀렸어요');return;}
    setAdminTry('');setAdminOpen(false);setAdminMode(true);
  }
  async function hardDeleteShopFromCloud(code){
    const c=cleanCode(code);
    if(!c||!db)return;

    // Firestore에서 특정 샵과 연결된 모든 문서를 최대한 안전하게 삭제
    // where 쿼리가 실패해도 전체 스캔 fallback으로 다시 지워서 "화면에는 없는데 Firebase에는 남은 코드"를 방지합니다.
    const deleteDocsSafely=async(colName,match)=>{
      let docs=[];
      try{
        const snap=await getDocs(query(collection(db,colName),where('shopCode','==',c)));
        docs=snap.docs;
      }catch(e){
        docs=[];
      }
      try{
        const allSnap=await getDocs(collection(db,colName));
        const extra=allSnap.docs.filter(d=>match(d));
        const map=new Map();
        [...docs,...extra].forEach(d=>map.set(d.id,d));
        docs=[...map.values()];
      }catch(e){}
      await Promise.all(docs.map(d=>deleteDoc(d.ref).catch(err=>console.warn('delete failed',colName,d.id,err))));
    };

    // 샵 문서 삭제
    await deleteDoc(shopRef(c)).catch(err=>console.warn('shop delete failed',c,err));

    // 이 샵의 고객 기록 삭제: 문서 id prefix + shopCode 필드 둘 다 검사
    await deleteDocsSafely(COL_RECORDS,d=>d.id.startsWith(c+'_')||cleanCode(d.data()?.shopCode)===c);

    // 이 샵의 공개 고객링크/재방문링크 삭제
    await deleteDocsSafely(COL_PUBLIC,d=>cleanCode(d.data()?.shopCode)===c);

    // 이 샵의 상담/동의 링크 삭제
    await deleteDocsSafely(COL_CONSULTS,d=>cleanCode(d.data()?.shopCode)===c);

    // 정말 샵 문서가 없어졌는지 한 번 더 확인
    const chk=await getDoc(shopRef(c)).catch(()=>null);
    if(chk?.exists?.())throw new Error(`Firebase에서 ${c} 샵 문서 삭제가 반영되지 않았어요. Firestore 규칙을 확인해주세요.`);
  }

  async function issueOwnerCode(){
    let code=cleanCode(ownerForm.code);
    const name=cleanText(ownerForm.name);
    const pw=cleanText(ownerForm.pw);

    if(!name||!pw){showT('샵 이름과 임시 비밀번호를 입력하세요');return;}
    if(pw!==ownerForm.pw2){showT('비밀번호가 일치하지 않아요');return;}

    try{
      requireCloud();

      // 코드 칸을 비워도 자동 발급되게 처리
      if(!code){
        for(let i=0;i<20;i++){
          const candidate=mkOwnerCode();
          const snap=await getDoc(shopRef(candidate));
          const localDup=latestShops.current.some(s=>cleanCode(s.shopCode)===candidate);
          if(!localDup&&!snap.exists()){code=candidate;break;}
        }
      }
      if(!code){showT('코드 자동 발급 실패. 직접 코드를 입력해주세요');return;}

      const localDup=latestShops.current.some(s=>cleanCode(s.shopCode)===code);
      if(localDup){showT(`목록에 이미 있는 코드입니다: ${code}`);return;}

      const cloudSnap=await getDoc(shopRef(code));
      if(cloudSnap.exists()){
        const ok=window.confirm(`코드 ${code}가 Firebase에 남아있어요.\n화면 목록에는 안 보여도 예전에 삭제가 덜 된 코드입니다.\n\n기존 ${code} 데이터를 완전히 삭제하고 새로 발급할까요?`);
        if(!ok){showT(`Firebase에 이미 남아있는 코드입니다: ${code}`);return;}
        await hardDeleteShopFromCloud(code);
        latestShops.current=latestShops.current.filter(s=>cleanCode(s.shopCode)!==code);
        setShopsRaw([...latestShops.current]);
      }

      const ns=mkShop(code,name,pw,[],[],{setupDone:false,secQ:SEC_QS[0],secA:'',updatedAt:nowISO()});
      await setDoc(shopRef(code),{...ns,recCount:0,updatedAt:nowISO()},{merge:false});

      latestShops.current=[...latestShops.current.filter(s=>cleanCode(s.shopCode)!==code),ns];
      setShopsRaw([...latestShops.current]);
      try{localStorage.setItem('cl_shops',JSON.stringify({shops:latestShops.current,adminPin:latestPin.current,ts:nowISO()}));}catch(e){}

      setOwnerForm({code:'',name:'',pw:'',pw2:''});
      setCloudStatus('원장 코드 저장됨 ✅');
      showT(`원장님 코드 발급 완료 ✅ 코드: ${code}`);
      setCopyBox(`원장님 코드: ${code}\n임시 비밀번호: ${pw}\n\n아래 주소에서 로그인 후 초기 세팅을 진행해주세요.\n${getAppBaseUrl()}`);
    }catch(e){
      console.error('owner code create failed',e);
      setCloudStatus('원장 코드 발급 실패 ❌ - '+e.message);
      alert('원장 코드 발급 실패:\n'+e.message);
    }
  }

  async function unlockShop(id){
    const target=latestShops.current.find(s=>s.id===id);
    const next={...target,locked:false,loginFails:0,resetLocked:false,resetFails:0,updatedAt:nowISO()};
    persist(p=>p.map(s=>s.id===id?next:s));
    if(db&&target?.shopCode)await saveShopToCloud(next).catch(()=>{});
    showT('잠금 해제 완료');
  }
  async function resetShopPw(id){
    const pw=prompt('새 임시 비밀번호를 입력하세요');
    if(!pw)return;
    const target=latestShops.current.find(s=>s.id===id);
    const next={...target,pw,setupDone:false,locked:false,loginFails:0,updatedAt:nowISO()};
    persist(p=>p.map(s=>s.id===id?next:s));
    if(db&&target?.shopCode)await saveShopToCloud(next).catch(()=>{});
    showT('임시 비밀번호 변경 완료');
  }
  async function deleteShop(id){
    if(deleteShopBusy)return;
    const target=latestShops.current.find(s=>s.id===id);
    if(!target)return;
    const code=cleanCode(target.shopCode);
    const ok=window.confirm(`'${target.name}' 샵을 삭제할까요?\n\n코드 ${code}\n고객기록, 고객링크, 재방문링크, 상담동의 링크까지 Firebase에서 같이 삭제됩니다.`);
    if(!ok)return;

    const prev=latestShops.current;
    setDeleteShopBusy(id);
    try{
      // 먼저 화면/로컬에서 즉시 제거
      const next=prev.filter(s=>s.id!==id&&cleanCode(s.shopCode)!==code);
      latestShops.current=next;
      setShopsRaw([...next]);
      try{localStorage.setItem('cl_shops',JSON.stringify({shops:next,adminPin:latestPin.current,ts:nowISO()}));}catch(e){}

      // Firebase에서도 완전 제거
      if(db)await hardDeleteShopFromCloud(code);

      setCloudStatus(`삭제 완료 ✅ (${code})`);
      showT(`🗑 ${code} 완전 삭제 완료`);
    }catch(e){
      console.error('delete shop failed',e);
      // Firebase 삭제 실패 시 목록 복구해서 새로고침 후 다시 살아나는 상황 방지
      latestShops.current=prev;
      setShopsRaw([...prev]);
      try{localStorage.setItem('cl_shops',JSON.stringify({shops:prev,adminPin:latestPin.current,ts:nowISO()}));}catch(err){}
      alert('삭제 실패:\n'+(e?.message||String(e))+'\n\nFirestore 규칙이 write 허용인지 확인해주세요.');
    }finally{
      setDeleteShopBusy(null);
    }
  }

  function changeAdminPin(){
    if(adminPinForm.old!==adminPin){showT('현재 비밀번호가 틀렸어요');return;}
    if(!adminPinForm.next||adminPinForm.next!==adminPinForm.next2){showT('새 비밀번호를 확인해주세요');return;}
    latestPin.current=adminPinForm.next;
    setAdminPin(adminPinForm.next);
    localStorage.setItem('cl_admin_pin',adminPinForm.next);
    setAdminPinForm({old:'',next:'',next2:''});showT('관리자 비밀번호 변경 완료');
  }
  function changeOwnerPw(){
    if(!shop)return;
    if(ownerPwForm.old!==shop.pw){showT('현재 비밀번호가 틀렸어요');return;}
    if(!ownerPwForm.next||ownerPwForm.next!==ownerPwForm.next2){showT('새 비밀번호를 확인해주세요');return;}
    persist(p=>p.map(s=>s.id===shop.id?{...s,pw:ownerPwForm.next,loginFails:0,locked:false}:s));
    setOwnerPwForm({old:'',next:'',next2:''});showT('비밀번호 변경 완료');
  }

  /* ── 비밀번호 찾기 ── */
  function startForgot(){setAuthScr('forgot');setForgot({step:1,code:'',answer:'',pw:'',pw2:'',shopId:null});}
  function doForgotNext(){
    if(forgot.step===1){
      const code=cleanCode(forgot.code);
      const s=latestShops.current.find(x=>cleanCode(x.shopCode)===code);
      if(!s){showT('등록되지 않은 코드입니다');return;}
      if(s.resetLocked){showT('잠겼어요. 관리자에게 문의해주세요');return;}
      if(!s.secA){showT('보안 질문이 없어요. 관리자에게 문의해주세요');return;}
      setForgot(p=>({...p,step:2,shopId:s.id}));return;
    }
    const s=latestShops.current.find(x=>x.id===forgot.shopId);
    if(!s)return;
    if(forgot.step===2){
      if(!sameAnswer(forgot.answer,s.secA)){
        const nf=(s.resetFails||0)+1;
        persist(p=>p.map(x=>x.id===s.id?{...x,resetFails:nf,resetLocked:nf>=3}:x));
        showT(nf>=3?'3회 틀려 잠겼어요':'정답이 아니에요');return;
      }
      setForgot(p=>({...p,step:3}));return;
    }
    if(forgot.step===3){
      if(!forgot.pw||forgot.pw!==forgot.pw2){showT('비밀번호를 확인해주세요');return;}
      persist(p=>p.map(x=>x.id===s.id?{...x,pw:forgot.pw,resetFails:0,resetLocked:false,locked:false,loginFails:0}:x));
      showT('비밀번호가 변경됐어요');setAuthScr('login');
    }
  }

  function finishSetup(){
    if(!shop)return;
    const name=cleanText(setup.name);
    if(!name||!setup.pw||!setup.secA){showT('모든 항목을 입력하세요');return;}
    if(setup.pw!==setup.pw2){showT('비밀번호가 일치하지 않아요');return;}
    const next={...shop,name,pw:setup.pw,secQ:setup.secQ,secA:cleanText(setup.secA),setupDone:true,updatedAt:nowISO()};
    persist(p=>p.map(s=>s.id===shop.id?next:s));
    if(db)saveShopToCloud(next).catch(()=>{});
    showT('초기 세팅 완료');
  }

  /* ── 기록 CRUD ── */
  const mkEF=(cat='헤어')=>{
    const fields=allFields[cat]||BASE_FIELDS['헤어'];
    return {nm:'',ph:'',dt:TODAY,cat,sv:'',fields:mkF(fields),al:'',nt:'',afterGuide:allAfter[cat]||'',hc:allHC[cat]||'',nv:'',before:null,after:null,tags:[],price:''};
  };
  function chCat(c){const fields=allFields[c]||BASE_FIELDS['헤어'];setForm(p=>({...p,cat:c,fields:mkF(fields),afterGuide:allAfter[c]||'',hc:allHC[c]||''}));}
  async function loadImg(key,file){
    if(!file)return;
    showT('사진 압축 중...');
    try{const url=await fileToDataUrl(file);setForm(p=>({...p,[key]:url}));showT('사진 업로드 완료');}
    catch(e){showT('사진 업로드 실패');}
  }
  function toggleTag(tag){setForm(p=>({...p,tags:p.tags?.includes(tag)?p.tags.filter(t=>t!==tag):[...(p.tags||[]),tag]}));}

  async function doSave(){
    if(!form.nm.trim()||!form.sv.trim()){showT('고객명과 시술 내용을 입력하세요');return;}
    if(!shop)return;

    try{requireCloud();}
    catch(e){
      setCloudStatus('Firebase 연결 실패 ❌ - '+e.message);
      showT('Firebase 연결 실패: 저장하지 않았어요');
      alert('핸드폰/노트북 연동 저장을 하려면 Firebase 연결이 먼저 필요해요.\n\n'+e.message);
      return;
    }

    const stamp=nowISO();
    const rec={...form,price:Number(form.price)||0,updatedAt:stamp};
    let savedRec;
    if(editId){
      const code=shop.recs.find(r=>r.id===editId)?.code||mkCode();
      savedRec={...rec,id:editId,code};
    }else{
      savedRec={...rec,id:mkId(),code:mkCode()};
    }

    // 클라우드 저장이 성공한 뒤에만 화면/로컬에 반영 → 기기마다 다르게 보이는 문제 방지
    try{
      await saveRecToCloud(shop.shopCode,savedRec);
      await savePublicRecord(shop,savedRec);

      if(editId){
        persist(p=>p.map(s=>s.id===shop.id?{...s,recs:s.recs.map(r=>r.id===editId?savedRec:r),updatedAt:stamp}:s));
        setSel(savedRec);setForm(null);setEditId(null);setScr('detail');
      }else{
        persist(p=>p.map(s=>s.id===shop.id?{...s,recs:[savedRec,...s.recs.filter(r=>r.id!==savedRec.id)],updatedAt:stamp}:s));
        setForm(null);setScr('dash');
      }

      showT(editId?'✅ 수정 완료':'✅ 기록 저장 완료');
      setCloudStatus('저장됨 ✅');
    }catch(e){
      console.warn('cloud save failed',e);
      setCloudStatus('클라우드 저장 실패 ❌ - '+e.message);
      alert('클라우드 저장 실패라서 기록을 저장하지 않았어요.\n이 상태에서 저장하면 핸드폰/노트북 연동이 안 됩니다.\n\n'+e.message);
    }
  }

  function doDelete(id){
    const code=shop?.shopCode;
    upd(s=>({...s,recs:s.recs.filter(r=>r.id!==id),updatedAt:nowISO()}));
    if(db&&code)deleteRecFromCloud(code,id).catch(()=>{});
    setDelId(null);showT('🗑 삭제됐습니다');setScr('dash');
  }

  function startEdit(rec){setForm({...rec,price:rec.price||''});setEditId(rec.id);setScr('add');}

  /* ── 템플릿 ── */
  function applyTpl(tpl){
    const fields=allFields[tpl.cat]||BASE_FIELDS['헤어'];
    const merged=mkF(fields);
    Object.entries(tpl.fields||{}).forEach(([k,v])=>{if(k in merged)merged[k]=v;});
    setForm(p=>({...p,cat:tpl.cat,sv:tpl.sv,fields:merged,afterGuide:tpl.afterGuide||allAfter[tpl.cat]||'',hc:tpl.hc||'',price:tpl.price||''}));
    setShowTpl(false);showT('📋 템플릿 적용됨');
  }
  function saveAsTpl(){
    if(!newTpl.name.trim()){showT('템플릿 이름을 입력하세요');return;}
    const tpl={id:mkId(),name:newTpl.name.trim(),cat:form.cat,sv:form.sv,fields:{...form.fields},afterGuide:form.afterGuide,hc:form.hc,price:Number(form.price)||0};
    upd(s=>({...s,templates:[...s.templates,tpl]}));
    setSavingTpl(false);setNewTpl({name:'',cat:'헤어'});showT('✅ 템플릿 저장됨');
  }
  function deleteTpl(id){upd(s=>({...s,templates:s.templates.filter(t=>t.id!==id)}));setDelTplId(null);showT('🗑 템플릿 삭제됨');}

  /* ── 커스텀 분야 ── */
  function addCat(){
    if(!newCat.name.trim()){showT('시술 이름을 입력하세요');return;}
    if(allCats.includes(newCat.name.trim())){showT('이미 존재하는 시술입니다');return;}
    upd(s=>({...s,customCats:[...s.customCats,{name:newCat.name.trim(),icon:newCat.icon}]}));
    setNewCat({name:'',icon:'✨'});showT('✅ 시술 추가됨');
  }
  function delCat(nm){upd(s=>({...s,customCats:s.customCats.filter(c=>c.name!==nm)}));setDelCatNm(null);showT('🗑 시술 삭제됨');}

  /* ── 예약 ── */
  function resetApptForm(date=schedDate){setApptForm({id:null,nm:'',ph:'',date:date||TODAY,time:'10:00',service:'',memo:'',status:'scheduled'});}
  function editAppt(a){setApptForm({...a});setSchedDate(a.date||TODAY);setSchedMonth(a.date||TODAY);setScheduleMode('calendar');}
  function saveAppt(){
    if(!apptForm.nm.trim()||!apptForm.date||!apptForm.time||!apptForm.service.trim()){showT('예약 정보를 입력하세요');return;}
    const item={...apptForm,id:apptForm.id||mkId(),nm:apptForm.nm.trim(),ph:apptForm.ph.trim(),service:apptForm.service.trim(),memo:apptForm.memo.trim(),status:apptForm.status||'scheduled'};
    upd(s=>({...s,appointments:[...(s.appointments||[]).filter(a=>a.id!==item.id),item]}));
    setSchedDate(item.date);setSchedMonth(item.date);resetApptForm(item.date);showT('예약 저장됨');
  }
  function deleteAppt(id){upd(s=>({...s,appointments:(s.appointments||[]).filter(a=>a.id!==id)}));resetApptForm();showT('예약 삭제됨');}
  function setApptStatus(id,status){upd(s=>({...s,appointments:(s.appointments||[]).map(a=>a.id===id?{...a,status}:a)}));showT(status==='visited'?'방문 완료':'상태 변경됨');}

  /* ── 사전 상담 ── */
  async function createConsult(){
    if(!consultForm.nm.trim()||!consultForm.service.trim()){showT('고객명과 시술 내용을 입력하세요');return;}
    if(!consultForm.cat){showT('시술 분야를 선택해주세요');return;}
    try{requireCloud();}
    catch(e){setCloudStatus('상담 링크 생성 실패 ❌ - '+e.message);showT('Firebase 연결 필요');alert(e.message);return;}
    const id=mkId();
    const data={
      id,shopCode:cleanCode(shop.shopCode),shopName:shop.name||'',
      nm:consultForm.nm.trim(),service:consultForm.service.trim(),
      cat:consultForm.cat,
      memo:consultForm.memo.trim(),
      submitted:false,createdAt:nowISO(),answers:{},
    };
    try{
      await setDoc(consultRef(id),data);
      const msg=makeConsultMsg(id,consultForm.nm,consultForm.service);
      const copyOk=await copyText(msg);
      if(!copyOk)setCopyBox(msg);
      else showT('✅ 상담 링크 메시지 복사됨!');
      setConsultForm({nm:'',service:'',cat:consultForm.cat,memo:''});
    }catch(e){showT('상담 생성 실패: '+e.message);}
  }

  async function copyConsultLink(c){
    const msg=makeConsultMsg(c.id,c.nm,c.service);
    const ok=await copyText(msg);
    if(!ok)setCopyBox(msg);
    else showT('✅ 상담 링크 복사됨!');
  }

  /* ── 엑셀 내보내기 ── */
  function exportExcel(){
    if(!shop)return;
    const h=['고객명','연락처','방문일','분야','시술','가격','알러지','태그','메모','다음방문'];
    const rows=shop.recs.map(r=>[r.nm,r.ph,r.dt,r.cat,r.sv,r.price||0,r.al||'없음',(r.tags||[]).join('|'),r.nt||'',r.nv||'']);
    const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const table=`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="UTF-8"></head><body><table border="1"><thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td style="mso-number-format:'\@';">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
    const blob=new Blob(['\uFEFF'+table],{type:'application/vnd.ms-excel;charset=utf-8;'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download=`고객기록_${shop.name||'CareLink'}.xls`;a.target='_blank';a.rel='noopener';
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    showT('📥 엑셀 다운로드 완료');
  }

  /* ── 통계 ── */
  const filtered=useMemo(()=>{
    if(!shop)return[];
    let r=[...shop.recs];
    if(fcat!=='전체')r=r.filter(x=>x.cat===fcat);
    if(ftag!=='전체')r=r.filter(x=>x.tags?.includes(ftag));
    if(q)r=r.filter(x=>x.nm.includes(q)||x.ph.includes(q));
    if(dateFrom)r=r.filter(x=>x.dt>=dateFrom);
    if(dateTo)r=r.filter(x=>x.dt<=dateTo);
    if(sortBy==='dt_desc')r.sort((a,b)=>b.dt.localeCompare(a.dt));
    else if(sortBy==='dt_asc')r.sort((a,b)=>a.dt.localeCompare(b.dt));
    else if(sortBy==='nm')r.sort((a,b)=>a.nm.localeCompare(b.nm,'ko'));
    else if(sortBy==='cat')r.sort((a,b)=>a.cat.localeCompare(b.cat,'ko'));
    return r;
  },[shop?.recs,fcat,ftag,q,dateFrom,dateTo,sortBy]);

  const reminders=useMemo(()=>{
    if(!shop)return[];
    const lim=new Date(TODAY);lim.setDate(lim.getDate()+14);
    const limStr=lim.toISOString().slice(0,10);
    return shop.recs.filter(r=>r.nv&&r.nv<=limStr).sort((a,b)=>a.nv.localeCompare(b.nv));
  },[shop?.recs]);

  const appointments=useMemo(()=>[...(shop?.appointments||[])].sort((a,b)=>`${a.date||''} ${a.time||''}`.localeCompare(`${b.date||''} ${b.time||''}`)),[shop?.appointments]);
  const selectedAppts=useMemo(()=>appointments.filter(a=>a.date===schedDate).sort((a,b)=>(a.time||'').localeCompare(b.time||'')),[appointments,schedDate]);
  const upcomingAppts=useMemo(()=>appointments.filter(a=>(a.status||'scheduled')==='scheduled'&&a.date>=TODAY),[appointments]);
  const visitedAppts=useMemo(()=>appointments.filter(a=>(a.status||'scheduled')==='visited').sort((a,b)=>`${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)),[appointments]);

  const monthlyData=useMemo(()=>{
    if(!shop)return[];
    const mc={},mr={};
    shop.recs.forEach(r=>{const m=r.dt.slice(0,7);mc[m]=(mc[m]||0)+1;mr[m]=(mr[m]||0)+(r.price||0);});
    return Object.entries(mc).sort().slice(-6).map(([m,v])=>({m:m.slice(5)+'월',v,rev:mr[m]||0}));
  },[shop?.recs]);
  const catData=useMemo(()=>{
    if(!shop)return[];
    const map={};shop.recs.forEach(r=>{map[r.cat]=(map[r.cat]||0)+1;});
    return allCats.filter(c=>map[c]).map((c,i)=>({name:c,value:map[c],color:CC[i%CC.length]}));
  },[shop?.recs,allCats]);
  const thisMonthRev=useMemo(()=>shop?.recs.filter(r=>r.dt.startsWith(TODAY.slice(0,7))).reduce((a,r)=>a+(r.price||0),0)||0,[shop?.recs]);
  const totalRev=useMemo(()=>shop?.recs.reduce((a,r)=>a+(r.price||0),0)||0,[shop?.recs]);

  const prevAl=rec=>shop?.recs.filter(r=>r.ph===rec.ph&&r.id!==rec.id&&r.al).map(r=>r.al)||[];
  const custRecs=cust=>[...(shop?.recs||[])].filter(r=>r.ph===cust.ph).sort((a,b)=>b.dt.localeCompare(a.dt));
  const formAlerts=useMemo(()=>form?.ph?shop?.recs.filter(r=>r.ph===form.ph&&r.al&&r.id!==editId).map(r=>r.al)||[]:[],[form?.ph,shop?.recs,editId]);

  /* ══════════════════════════════════════════
     RENDER - 공개 URL
  ══════════════════════════════════════════ */
  if(!dataReady)return <div style={{minHeight:'100vh',background:C.cr,display:'flex',alignItems:'center',justifyContent:'center',color:C.tm,fontWeight:700}}>불러오는 중...</div>;

  // 사전 상담 폼
  if(consultIdParam) return <ConsultFormView consultId={consultIdParam}/>;

  // 케어링크 공개 뷰
  if(publicCode){
    if(!publicChecked)return <div style={{minHeight:'100vh',background:C.cr,display:'flex',alignItems:'center',justifyContent:'center',color:C.tm,fontWeight:700}}>케어 링크 불러오는 중...</div>;
    if(publicRec)return <PublicCareView shop={publicRec.shop} rec={publicRec.rec}/>;
    return <PublicNotFound/>;
  }

  /* ── 초기 세팅 ── */
  if(curId&&shop&&!shop.setupDone) return (
    <div style={{minHeight:'100vh',background:`linear-gradient(135deg,#5a2830,${C.pd},${C.p})`,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
      <Card style={{maxWidth:430,width:'100%'}}>
        <div style={{textAlign:'center',marginBottom:20}}>
          <div style={{fontFamily:'Georgia,serif',fontStyle:'italic',color:C.pd,fontSize:25,fontWeight:700}}>초기 세팅</div>
          <div style={{fontSize:12,color:C.tm,marginTop:6}}>처음 1번만 설정하면 돼요</div>
        </div>
        <div style={{marginBottom:12}}><Lbl>샵 이름</Lbl><Inp value={setup.name} onChange={e=>setSetup(p=>({...p,name:e.target.value}))} placeholder="샵 이름"/></div>
        <div style={{marginBottom:12}}><Lbl>새 비밀번호</Lbl><PwInp value={setup.pw} onChange={e=>setSetup(p=>({...p,pw:e.target.value}))} placeholder="새 비밀번호"/></div>
        <div style={{marginBottom:12}}><Lbl>비밀번호 확인</Lbl><PwInp value={setup.pw2} onChange={e=>setSetup(p=>({...p,pw2:e.target.value}))} placeholder="비밀번호 확인"/></div>
        <div style={{marginBottom:12}}><Lbl>비밀번호 찾기 질문</Lbl>
          <select value={setup.secQ} onChange={e=>setSetup(p=>({...p,secQ:e.target.value}))} style={{background:'white',border:`1px solid ${C.pk}`,borderRadius:8,padding:'9px 12px',fontFamily:'inherit',fontSize:13,color:C.td,outline:'none',width:'100%'}}>
            {SEC_QS.map(q=><option key={q} value={q}>{q}</option>)}
          </select>
        </div>
        <div style={{marginBottom:18}}><Lbl>정답</Lbl><Inp value={setup.secA} onChange={e=>setSetup(p=>({...p,secA:e.target.value}))} placeholder="정답 입력"/></div>
        <Btn onClick={finishSetup} bg={C.p} style={{width:'100%',padding:13,fontSize:14,borderRadius:10}}>세팅 완료</Btn>
        <button onClick={doLogout} style={{display:'block',margin:'14px auto 0',background:'none',border:'none',color:C.tm,fontSize:12,cursor:'pointer',fontFamily:'inherit'}}>로그아웃</button>
      </Card>
      {toast&&<Toast msg={toast}/>}
    </div>
  );

  /* ── 관리자 페이지 ── */
  if(!curId&&adminMode) return (
    <div style={{minHeight:'100vh',background:C.cr}}>
      <TopBar title="관리자 페이지" right={<Btn onClick={()=>setAdminMode(false)} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`}}>나가기</Btn>}/>
      <div style={{maxWidth:900,margin:'0 auto',padding:'20px 16px'}}>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:12}}>원장님 코드 발급</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:10}}>
            <div><Lbl>원장님 코드</Lbl><Inp value={ownerForm.code} onChange={e=>setOwnerForm(p=>({...p,code:e.target.value}))} placeholder="예) ONSE001"/></div>
            <div><Lbl>샵 이름</Lbl><Inp value={ownerForm.name} onChange={e=>setOwnerForm(p=>({...p,name:e.target.value}))} placeholder="샵 이름"/></div>
            <div><Lbl>임시 비밀번호</Lbl><PwInp value={ownerForm.pw} onChange={e=>setOwnerForm(p=>({...p,pw:e.target.value}))} placeholder="임시 비밀번호"/></div>
            <div><Lbl>비밀번호 확인</Lbl><PwInp value={ownerForm.pw2} onChange={e=>setOwnerForm(p=>({...p,pw2:e.target.value}))} placeholder="한 번 더 입력"/></div>
          </div>
          <Btn onClick={issueOwnerCode} bg={C.p} style={{marginTop:12}}>+ 원장님 코드 발급</Btn>
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:12}}>발급된 샵 목록</div>
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {shops.map(s=>(
              <div key={s.id} style={{background:C.cr,border:`1px solid ${C.pk}`,borderRadius:12,padding:12,display:'flex',gap:10,alignItems:'center',flexWrap:'wrap',width:'100%',maxWidth:'100%',overflow:'hidden'}}>
                <div style={{display:'flex',alignItems:'center',gap:8,flex:'1 1 260px',minWidth:0,flexWrap:'wrap'}}>
                  <b style={{color:C.td,fontSize:14,lineHeight:1.35,minWidth:0,maxWidth:'100%',wordBreak:'break-word',overflowWrap:'anywhere'}}>{s.name}</b>
                  <span style={{fontFamily:'monospace',color:C.pd,fontWeight:800,fontSize:13,lineHeight:1.35,minWidth:0,maxWidth:'100%',wordBreak:'break-word',overflowWrap:'anywhere'}}>{s.shopCode}</span>
                  <span style={{fontSize:11,color:C.tm,whiteSpace:'nowrap'}}>기록 {s.recs?.length||0}건</span>
                  {!s.setupDone&&<Bdg bg={C.go} col="white">초기세팅 전</Bdg>}
                  {s.locked&&<Bdg bg={C.al} col="white">잠김</Bdg>}
                </div>
                <div style={{marginLeft:'auto',display:'flex',gap:6,flexWrap:'wrap',justifyContent:'flex-end',maxWidth:'100%'}}>
                  <Btn onClick={()=>unlockShop(s.id)} bg={C.cr} col={C.tm} disabled={deleteShopBusy===s.id} style={{border:`1px solid ${C.pk}`,fontSize:11,padding:'6px 10px'}}>잠금 해제</Btn>
                  <Btn onClick={()=>resetShopPw(s.id)} bg={C.cr} col={C.tm} disabled={deleteShopBusy===s.id} style={{border:`1px solid ${C.pk}`,fontSize:11,padding:'6px 10px'}}>비번 재발급</Btn>
                  <Btn onClick={()=>deleteShop(s.id)} bg="rgba(217,67,67,.1)" col={C.al} disabled={deleteShopBusy===s.id} style={{border:`1px solid ${C.al}`,fontSize:11,padding:'6px 10px'}}>{deleteShopBusy===s.id?'삭제 중...':'삭제'}</Btn>
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:12}}>관리자 비밀번호 변경</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:10}}>
            <div><Lbl>현재 비밀번호</Lbl><PwInp value={adminPinForm.old} onChange={e=>setAdminPinForm(p=>({...p,old:e.target.value}))} placeholder="현재"/></div>
            <div><Lbl>새 비밀번호</Lbl><PwInp value={adminPinForm.next} onChange={e=>setAdminPinForm(p=>({...p,next:e.target.value}))} placeholder="새 비밀번호"/></div>
            <div><Lbl>확인</Lbl><PwInp value={adminPinForm.next2} onChange={e=>setAdminPinForm(p=>({...p,next2:e.target.value}))} placeholder="한 번 더"/></div>
          </div>
          <Btn onClick={changeAdminPin} bg={C.pd} style={{marginTop:12}}>변경</Btn>
        </Card>
      </div>
      {toast&&<Toast msg={toast}/>}
    </div>
  );

  /* ── 로그인 ── */
  if(!curId) return (
    <div style={{minHeight:'100vh',background:`linear-gradient(135deg,#5a2830,${C.pd},${C.p})`,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
      <Card style={{maxWidth:420,width:'100%'}}>
        <div style={{textAlign:'center',marginBottom:24}}>
          <div style={{fontSize:10,letterSpacing:'.35em',color:C.tm,marginBottom:8}}>BEAUTY · CARE · PLATFORM</div>
          <div style={{fontFamily:'Georgia,serif',fontStyle:'italic',color:C.pd,fontSize:28,fontWeight:700}}>고객 Care Link</div>
          <div style={{fontSize:11,color:C.tm,marginTop:5}}>원장님 로그인</div>
        </div>
        {authScr==='login'&&<>
          <div style={{marginBottom:12}}><Lbl>원장님 코드</Lbl><Inp value={lf.code} onChange={e=>setLf(p=>({...p,code:e.target.value}))} placeholder="발급받은 코드"/></div>
          <div style={{marginBottom:8}}><Lbl>비밀번호</Lbl><PwInp value={lf.pw} onChange={e=>setLf(p=>({...p,pw:e.target.value}))} placeholder="비밀번호"/></div>
          <div style={{background:C.cr,borderRadius:8,padding:'8px 12px',fontSize:11,color:C.tm,marginBottom:16}}>💡 예시: <b>SAMPLE001</b> / <b>1234</b></div>
          <Btn onClick={doLogin} bg={C.p} style={{width:'100%',padding:13,fontSize:14,borderRadius:10}}>로그인 →</Btn>
          <button onClick={startForgot} style={{display:'block',margin:'12px auto 0',background:'none',border:'none',color:C.tm,fontSize:12,cursor:'pointer',fontFamily:'inherit',textDecoration:'underline'}}>비밀번호를 잊으셨나요?</button>
        </>}
        {authScr==='forgot'&&<>
          <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:12}}>비밀번호 찾기</div>
          {forgot.step===1&&<div style={{marginBottom:12}}><Lbl>원장님 코드</Lbl><Inp value={forgot.code} onChange={e=>setForgot(p=>({...p,code:e.target.value}))} placeholder="발급받은 코드"/></div>}
          {forgot.step===2&&<><div style={{background:C.cr,border:`1px solid ${C.pk}`,borderRadius:10,padding:12,marginBottom:12,fontSize:13,color:C.td,fontWeight:700}}>{shops.find(s=>s.id===forgot.shopId)?.secQ}</div><div style={{marginBottom:12}}><Lbl>정답</Lbl><Inp value={forgot.answer} onChange={e=>setForgot(p=>({...p,answer:e.target.value}))} placeholder="정답"/></div></>}
          {forgot.step===3&&<><div style={{marginBottom:12}}><Lbl>새 비밀번호</Lbl><PwInp value={forgot.pw} onChange={e=>setForgot(p=>({...p,pw:e.target.value}))} placeholder="새 비밀번호"/></div><div style={{marginBottom:12}}><Lbl>확인</Lbl><PwInp value={forgot.pw2} onChange={e=>setForgot(p=>({...p,pw2:e.target.value}))} placeholder="한 번 더"/></div></>}
          <Btn onClick={doForgotNext} bg={C.p} style={{width:'100%',padding:13,fontSize:14,borderRadius:10}}>{forgot.step===3?'비밀번호 변경':'다음 →'}</Btn>
          <button onClick={()=>setAuthScr('login')} style={{display:'block',margin:'12px auto 0',background:'none',border:'none',color:C.tm,fontSize:12,cursor:'pointer',fontFamily:'inherit'}}>← 로그인으로</button>
        </>}
        <div style={{display:'flex',gap:5,justifyContent:'center',marginTop:18,opacity:.55}}>
          {[0,1,2,3,4].map(i=><button key={i} onClick={clickHiddenDot} style={{width:4,height:4,borderRadius:'50%',border:'none',padding:0,background:i<dotN?C.p:C.pk,cursor:'pointer'}}/>)}
        </div>
      </Card>
      {adminOpen&&<div style={{position:'fixed',inset:0,background:'rgba(61,40,40,.5)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
        <Card style={{maxWidth:320,width:'100%'}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:12}}>관리자 로그인</div>
          <PwInp value={adminTry} onChange={e=>setAdminTry(e.target.value)} placeholder="관리자 비밀번호"/>
          <div style={{display:'flex',gap:8,marginTop:12}}>
            <Btn onClick={()=>{setAdminOpen(false);setAdminTry('');}} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,flex:1}}>취소</Btn>
            <Btn onClick={doAdminLogin} bg={C.pd} style={{flex:1}}>입장</Btn>
          </div>
        </Card>
      </div>}
      {copyBox&&<CopyModal text={copyBox} onClose={()=>setCopyBox('')}/>}
      {toast&&<Toast msg={toast}/>}
    </div>
  );

  /* ══════════════════════════════════════════
     DASHBOARD
  ══════════════════════════════════════════ */
  if(scr==='dash'){
    const overdue=reminders.filter(r=>r.nv<TODAY).length;
    const pendingConsults=consultList.filter(c=>c.submitted&&!c.checked).length;
    return (
      <div style={{minHeight:'100vh',background:C.cr}}>
        <TopBar shopNm={shop?.name} right={<>
          <Btn onClick={exportExcel} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,fontSize:12,padding:'6px 11px'}}>📥 엑셀</Btn>
          <Btn onClick={()=>setScr('settings')} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,fontSize:12,padding:'6px 11px'}}>⚙ 설정</Btn>
          <Btn onClick={()=>{setForm(mkEF());setEditId(null);setScr('add');}} bg={C.p}>＋ 새 기록</Btn>
          <Btn onClick={()=>setLogoutCfm(true)} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,fontSize:12,padding:'6px 11px'}}>로그아웃</Btn>
        </>}/>
        <div className="mobile-page" style={{maxWidth:1100,margin:'0 auto',padding:'20px 16px'}}>

          {/* 통계 카드 */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:10,marginBottom:14}}>
            {[
              {l:'전체 기록',v:shop.recs.length+'건',c:C.p},
              {l:'이번 달',v:shop.recs.filter(r=>r.dt.startsWith(TODAY.slice(0,7))).length+'건',c:C.pd},
              {l:'이번 달 매출',v:thisMonthRev>0?thisMonthRev.toLocaleString()+'원':'-',c:C.go},
              {l:'재방문 알림',v:reminders.length+'건',c:overdue>0?C.al:C.go},
              {l:'상담 미확인',v:pendingConsults+'건',c:pendingConsults>0?C.al:C.go},
            ].map((s,i)=>(
              <Card key={i} style={{textAlign:'center',borderTop:`3px solid ${s.c}`,padding:14}}>
                <div style={{fontFamily:'Georgia,serif',fontStyle:'italic',fontSize:20,color:s.c,lineHeight:1.2,marginBottom:4}}>{s.v}</div>
                <div style={{fontSize:10,fontWeight:700,color:C.td}}>{s.l}</div>
              </Card>
            ))}
          </div>

          {/* 탭 */}
          <div className="mobile-tabs dash-main-tabs" style={{display:'flex',gap:6,marginBottom:12,flexWrap:'wrap'}}>
            {[
              ['list','📋 고객 목록'],
              ['schedule','🗓 예약'],
              ['consult',`📨 상담${pendingConsults>0?' ('+pendingConsults+')':''}`],
              ['stats','📊 통계'],
              ['reminders',`🔔 재방문${overdue>0?' ('+overdue+')':''}`],
            ].map(([k,l])=>(
              <button key={k} onClick={()=>setDashTab(k)} style={{background:dashTab===k?C.p:'white',color:dashTab===k?'white':C.tm,border:`1px solid ${dashTab===k?C.p:C.pk}`,padding:'7px 15px',fontSize:12,borderRadius:999,cursor:'pointer',fontFamily:'inherit',fontWeight:700}}>{l}</button>
            ))}
          </div>

          {/* ── 고객 목록 탭 ── */}
          {dashTab==='list'&&<>
            <Card style={{marginBottom:12}}>
              <div className="mobile-filter-row" style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'flex-end'}}>
                <div style={{flex:1,minWidth:160}}><Inp value={q} onChange={e=>setQ(e.target.value)} placeholder="고객명·연락처 검색..."/></div>
                <div>
                  <Lbl style={{marginBottom:4}}>기간</Lbl>
                  <div className="mobile-date-row" style={{display:'flex',gap:5,alignItems:'center'}}>
                    <Inp type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} style={{width:120}}/>
                    <span style={{color:C.tm,fontSize:11}}>~</span>
                    <Inp type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} style={{width:120}}/>
                    {(dateFrom||dateTo)&&<Btn onClick={()=>{setDateFrom('');setDateTo('');}} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,fontSize:11,padding:'6px 9px'}}>✕</Btn>}
                  </div>
                </div>
                <div>
                  <Lbl style={{marginBottom:4}}>정렬</Lbl>
                  <select value={sortBy} onChange={e=>setSortBy(e.target.value)} style={{background:'white',border:`1px solid ${C.pk}`,borderRadius:8,padding:'9px 10px',fontFamily:'inherit',fontSize:12,color:C.td,outline:'none',minWidth:100}}>
                    <option value="dt_desc">최신순</option><option value="dt_asc">오래된순</option>
                    <option value="nm">이름순</option><option value="cat">분야순</option>
                  </select>
                </div>
              </div>
              <div style={{display:'flex',flexWrap:'wrap',gap:5,marginTop:10}}>
                <div style={{fontSize:10,color:C.tm,fontWeight:700,alignSelf:'center',marginRight:4}}>분야</div>
                {['전체',...allCats].map(c=>(
                  <button key={c} onClick={()=>setFcat(c)} style={{background:fcat===c?C.p:'white',color:fcat===c?'white':C.tm,border:`1px solid ${fcat===c?C.p:C.pk}`,padding:'4px 10px',fontSize:11,borderRadius:999,cursor:'pointer',fontFamily:'inherit',fontWeight:700}}>
                    {c!=='전체'?allIC[c]+' ':''}{c}
                  </button>
                ))}
              </div>
              <div style={{display:'flex',flexWrap:'wrap',gap:5,marginTop:8}}>
                <div style={{fontSize:10,color:C.tm,fontWeight:700,alignSelf:'center',marginRight:4}}>태그</div>
                {['전체',...TAGS].map(t=>{const clr=TAG_CLR[t];return <button key={t} onClick={()=>setFtag(t)} style={{background:ftag===t?(clr?clr.bg:C.p):'white',color:ftag===t?(clr?clr.col:'white'):C.tm,border:`1px solid ${ftag===t?(clr?clr.bg:C.p):C.pk}`,padding:'4px 10px',fontSize:11,borderRadius:999,cursor:'pointer',fontFamily:'inherit',fontWeight:700}}>{t}</button>;})}
              </div>
            </Card>
            {filtered.length===0&&<Card><div style={{padding:'28px',textAlign:'center',color:C.tm,fontSize:13}}>검색 결과가 없습니다</div></Card>}
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              {filtered.map((r,i)=>{
                const hasAl=!!r.al;
                return (
                  <div key={r.id} onClick={()=>{setSel(r);setScr('detail');}} style={{background:'white',borderRadius:14,padding:'13px 16px',boxShadow:'0 2px 8px rgba(201,123,132,.08)',cursor:'pointer',borderLeft:`4px solid ${hasAl?C.al:C.pk}`,display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
                    <div style={{width:38,height:38,borderRadius:12,background:C.pl,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,flexShrink:0}}>{allIC[r.cat]||'✦'}</div>
                    <div style={{flex:1,minWidth:120}}>
                      <div style={{fontWeight:700,color:C.td,fontSize:14,display:'flex',alignItems:'center',gap:5,flexWrap:'wrap'}}>
                        {r.nm}{hasAl&&<Bdg bg={C.al} col="white">⚠ 알러지</Bdg>}
                        {(r.tags||[]).map(t=><Bdg key={t} bg={TAG_CLR[t]?.bg||C.p} col={TAG_CLR[t]?.col||'white'}>{t}</Bdg>)}
                      </div>
                      <div style={{fontSize:12,color:C.tm,marginTop:3}}>{r.sv} · {r.cat} · {r.dt}</div>
                    </div>
                    <div style={{textAlign:'right',flexShrink:0}}>
                      {r.price>0&&<div style={{fontSize:13,color:C.go,fontWeight:700}}>{r.price.toLocaleString()}원</div>}
                      <div style={{fontSize:11,color:C.p,fontWeight:700,marginTop:2}}>열기 →</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>}

          {/* ── 예약 탭 ── */}
          {dashTab==='schedule'&&<>
            <div className="mobile-tabs dash-sub-tabs" style={{display:'flex',gap:6,marginBottom:12,flexWrap:'wrap'}}>
              {[['calendar','달력'],['upcoming',`예정 ${upcomingAppts.length}`],['visited',`방문 ${visitedAppts.length}`]].map(([k,l])=>(
                <button key={k} onClick={()=>setScheduleMode(k)} style={{background:scheduleMode===k?C.p:'white',color:scheduleMode===k?'white':C.tm,border:`1px solid ${scheduleMode===k?C.p:C.pk}`,padding:'7px 13px',fontSize:12,borderRadius:999,cursor:'pointer',fontFamily:'inherit',fontWeight:700}}>{l}</button>
              ))}
            </div>
            {scheduleMode==='calendar'&&<div style={{display:'grid',gridTemplateColumns:'minmax(280px,1.05fr) minmax(280px,.95fr)',gap:14}} className="mobile-two">
              <Card>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12,gap:8}}>
                  <Btn onClick={()=>setSchedMonth(addMonths(schedMonth,-1))} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,padding:'6px 10px'}}>‹</Btn>
                  <div style={{fontWeight:800,color:C.pd,fontSize:16}}>{schedMonth.slice(0,7).replace('-','년 ')}월</div>
                  <Btn onClick={()=>setSchedMonth(addMonths(schedMonth,1))} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,padding:'6px 10px'}}>›</Btn>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:4,marginBottom:5}}>
                  {['일','월','화','수','목','금','토'].map(d=><div key={d} style={{textAlign:'center',fontSize:11,fontWeight:800,color:C.tm,padding:5}}>{d}</div>)}
                </div>
                <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:4}}>
                  {monthDays(schedMonth).map((d,i)=>{
                    const cnt=d?appointments.filter(a=>a.date===d&&(a.status||'scheduled')!=='cancelled').length:0;
                    const on=d===schedDate;const today=d===TODAY;
                    return <button key={i} disabled={!d} onClick={()=>{setSchedDate(d);setApptForm(p=>({...p,date:d,id:null}));}} style={{minHeight:52,border:`1px solid ${on?C.p:C.pk}`,borderRadius:10,background:on?C.pk:'white',opacity:d?1:.35,cursor:d?'pointer':'default',fontFamily:'inherit',padding:4,position:'relative'}}>
                      <div style={{fontSize:12,fontWeight:800,color:today?C.al:C.td}}>{d?Number(d.slice(-2)):''}</div>
                      {cnt>0&&<div style={{margin:'4px auto 0',width:18,height:18,borderRadius:999,background:C.p,color:'white',fontSize:10,fontWeight:800,display:'flex',alignItems:'center',justifyContent:'center'}}>{cnt}</div>}
                    </button>;
                  })}
                </div>
              </Card>
              <div>
                <Card style={{marginBottom:12}}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginBottom:10}}>
                    <div><div style={{fontWeight:800,color:C.pd,fontSize:15}}>예약 {apptForm.id?'수정':'추가'}</div><div style={{fontSize:11,color:C.tm,marginTop:2}}>{schedDate}</div></div>
                    {apptForm.id&&<Btn onClick={()=>resetApptForm(schedDate)} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,fontSize:11,padding:'6px 10px'}}>새 예약</Btn>}
                  </div>
                  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:8,marginBottom:8}} className="mobile-two">
                    <div><Lbl>고객명 *</Lbl><Inp value={apptForm.nm} onChange={e=>setApptForm(p=>({...p,nm:e.target.value}))} placeholder="고객명"/></div>
                    <div><Lbl>연락처</Lbl><Inp value={apptForm.ph} onChange={e=>setApptForm(p=>({...p,ph:e.target.value}))} placeholder="010-0000-0000"/></div>
                    <div><Lbl>날짜 *</Lbl><Inp type="date" value={apptForm.date} onChange={e=>{setApptForm(p=>({...p,date:e.target.value}));setSchedDate(e.target.value);setSchedMonth(e.target.value);}}/></div>
                    <div><Lbl>시간 *</Lbl><Inp type="time" value={apptForm.time} onChange={e=>setApptForm(p=>({...p,time:e.target.value}))}/></div>
                  </div>
                  <div style={{marginBottom:8}}><Lbl>시술 *</Lbl><Inp value={apptForm.service} onChange={e=>setApptForm(p=>({...p,service:e.target.value}))} placeholder="예) 반영구 눈썹"/></div>
                  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:8,marginBottom:10}} className="mobile-two">
                    <div><Lbl>상태</Lbl>
                      <select value={apptForm.status} onChange={e=>setApptForm(p=>({...p,status:e.target.value}))} style={{background:'white',border:`1px solid ${C.pk}`,borderRadius:8,padding:'9px 10px',fontFamily:'inherit',fontSize:13,color:C.td,width:'100%'}}>
                        <option value="scheduled">방문 예정</option><option value="visited">방문 완료</option><option value="cancelled">취소</option>
                      </select>
                    </div>
                    <div><Lbl>메모</Lbl><Inp value={apptForm.memo} onChange={e=>setApptForm(p=>({...p,memo:e.target.value}))} placeholder="간단 메모"/></div>
                  </div>
                  <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:8}}>
                    <Btn onClick={saveAppt} bg={C.p}>{apptForm.id?'수정 저장':'예약 저장'}</Btn>
                    {apptForm.id&&<Btn onClick={()=>deleteAppt(apptForm.id)} bg="rgba(217,67,67,.1)" col={C.al} style={{border:`1px solid ${C.al}`}}>삭제</Btn>}
                  </div>
                  {/* 상담 링크 바로 복사 */}
                  {apptForm.nm.trim()&&apptForm.service.trim()&&<div style={{marginTop:4,paddingTop:12,borderTop:`1px dashed ${C.pk}`}}>
                    <div style={{fontSize:11,color:C.tm,marginBottom:8,fontWeight:700}}>📨 사전 상담동의서 링크 보내기</div>
                    {/* 분야 선택 칩 */}
                    <div style={{display:'flex',flexWrap:'wrap',gap:5,marginBottom:8}}>
                      {allCats.map(c=>{
                        const on=consultForm.cat===c;
                        return <button key={c} onClick={()=>setConsultForm(p=>({...p,cat:c}))}
                          style={{display:'inline-flex',alignItems:'center',gap:4,background:on?C.p:'white',color:on?'white':C.tm,border:`1.5px solid ${on?C.p:C.pk}`,padding:'5px 10px',fontSize:11,borderRadius:999,cursor:'pointer',fontFamily:'inherit',fontWeight:700}}>
                          {allIC[c]||'✦'} {c}
                        </button>;
                      })}
                    </div>
                    <Btn onClick={async()=>{
                      try{requireCloud();}catch(e){setCloudStatus('상담 링크 생성 실패 ❌ - '+e.message);showT('Firebase 연결 필요');alert(e.message);return;}
                      const id=mkId();
                      const data={id,shopCode:cleanCode(shop.shopCode),shopName:shop.name||'',nm:apptForm.nm.trim(),service:apptForm.service.trim(),cat:consultForm.cat||'반영구',memo:apptForm.memo.trim(),submitted:false,createdAt:nowISO(),answers:{}};
                      try{
                        await setDoc(consultRef(id),data);
                        const msg=makeConsultMsg(id,apptForm.nm,apptForm.service);
                        const ok=await copyText(msg);
                        if(!ok)setCopyBox(msg);else showT('✅ 상담 링크 복사됨!');
                      }catch(e){showT('상담 생성 실패');}
                    }} bg={C.go} style={{fontSize:12,padding:'9px 16px',borderRadius:10}}>
                      📋 {consultForm.cat||'반영구'} 상담동의서 링크 복사
                    </Btn>
                  </div>}
                </Card>
                <Card>
                  <div style={{fontWeight:800,color:C.pd,fontSize:15,marginBottom:10}}>{schedDate} 예약</div>
                  {selectedAppts.length===0&&<div style={{padding:18,textAlign:'center',fontSize:13,color:C.tm,background:C.cr,borderRadius:10}}>이 날 등록된 예약이 없어요</div>}
                  <div style={{display:'flex',flexDirection:'column',gap:8}}>
                    {selectedAppts.map(a=>(
                      <div key={a.id} style={{background:a.status==='visited'?'rgba(107,143,113,.08)':a.status==='cancelled'?'rgba(217,67,67,.06)':C.cr,border:`1px solid ${a.status==='cancelled'?C.al:C.pk}`,borderRadius:12,padding:12}}>
                        <div style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
                          <div style={{fontWeight:800,color:C.td}}>{a.time} · {a.nm}</div>
                          <Bdg bg={a.status==='visited'?'#6B8F71':a.status==='cancelled'?C.al:C.go} col="white">{APPT_STATUS[a.status||'scheduled']}</Bdg>
                        </div>
                        <div style={{fontSize:12,color:C.tm,marginTop:4}}>{a.service}{a.ph?` · ${a.ph}`:''}{a.memo?` · ${a.memo}`:''}</div>
                        <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:8}}>
                          <Btn onClick={()=>editAppt(a)} bg="white" col={C.pd} style={{border:`1px solid ${C.pl}`,fontSize:11,padding:'5px 10px'}}>수정</Btn>
                          <Btn onClick={()=>setApptStatus(a.id,'visited')} bg="rgba(107,143,113,.12)" col="#6B8F71" style={{border:'1px solid #6B8F71',fontSize:11,padding:'5px 10px'}}>방문 완료</Btn>
                          <Btn onClick={()=>setApptStatus(a.id,'cancelled')} bg="rgba(217,67,67,.08)" col={C.al} style={{border:`1px solid ${C.al}`,fontSize:11,padding:'5px 10px'}}>취소</Btn>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>}
            {scheduleMode!=='calendar'&&<Card>
              <div style={{fontWeight:800,color:C.pd,fontSize:15,marginBottom:12}}>{scheduleMode==='upcoming'?'방문 예정':'방문 손님'}</div>
              {(scheduleMode==='upcoming'?upcomingAppts:visitedAppts).length===0&&<div style={{padding:26,textAlign:'center',fontSize:13,color:C.tm,background:C.cr,borderRadius:10}}>표시할 일정이 없어요</div>}
              <div style={{display:'flex',flexDirection:'column',gap:8}}>
                {(scheduleMode==='upcoming'?upcomingAppts:visitedAppts).map(a=>(
                  <div key={a.id} style={{background:C.cr,border:`1px solid ${C.pk}`,borderRadius:12,padding:13,display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
                    <div style={{width:48,textAlign:'center',flexShrink:0}}>
                      <div style={{fontSize:11,color:C.tm,fontWeight:800}}>{a.date?.slice(5)}</div>
                      <div style={{fontSize:14,color:C.pd,fontWeight:900}}>{a.time}</div>
                    </div>
                    <div style={{flex:1,minWidth:160}}>
                      <div style={{fontWeight:800,color:C.td,fontSize:14}}>{a.nm}</div>
                      <div style={{fontSize:12,color:C.tm,marginTop:3}}>{a.service}{a.ph?` · ${a.ph}`:''}</div>
                    </div>
                    <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                      <Btn onClick={()=>editAppt(a)} bg="white" col={C.pd} style={{border:`1px solid ${C.pl}`,fontSize:11,padding:'5px 10px'}}>수정</Btn>
                      {a.status!=='visited'&&<Btn onClick={()=>setApptStatus(a.id,'visited')} bg="#6B8F71" style={{fontSize:11,padding:'5px 10px'}}>방문 완료</Btn>}
                    </div>
                  </div>
                ))}
              </div>
            </Card>}
          </>}

          {/* ── 사전 상담 탭 ── */}
          {dashTab==='consult'&&<>
            {/* 새 상담 생성 카드 */}
            <Card style={{marginBottom:14,border:`2px solid ${C.pl}`}}>
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:14}}>
                <div style={{width:40,height:40,borderRadius:12,background:`linear-gradient(135deg,${C.pd},${C.p})`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20}}>📨</div>
                <div>
                  <div style={{fontWeight:800,color:C.pd,fontSize:15}}>새 상담 링크 생성</div>
                  <div style={{fontSize:11,color:C.tm,marginTop:2}}>분야 선택 → 입력 → 버튼 하나로 복사</div>
                </div>
              </div>

              {/* 분야 선택 */}
              <div style={{marginBottom:14}}>
                <Lbl>시술 분야 *</Lbl>
                <div style={{display:'flex',flexWrap:'wrap',gap:6,marginTop:4}}>
                  {allCats.map(c=>{
                    const on=consultForm.cat===c;
                    return (
                      <button key={c} onClick={()=>setConsultForm(p=>({...p,cat:c}))}
                        style={{display:'flex',alignItems:'center',gap:5,background:on?C.p:'white',color:on?'white':C.tm,border:`1.5px solid ${on?C.p:C.pk}`,padding:'7px 13px',fontSize:12,borderRadius:999,cursor:'pointer',fontFamily:'inherit',fontWeight:700,transition:'all .15s'}}>
                        <span>{allIC[c]||'✦'}</span>{c}
                      </button>
                    );
                  })}
                </div>
                {consultForm.cat&&(
                  <div style={{marginTop:8,background:C.cr,borderRadius:10,padding:'8px 12px',fontSize:11,color:C.tm}}>
                    📋 <b style={{color:C.pd}}>{consultForm.cat}</b> 전용 질문 {(CAT_QUESTIONS[consultForm.cat]||[]).length}개 + 공통 질문 {COMMON_QUESTIONS.length}개 + 동의 1개 = 총 {(CAT_QUESTIONS[consultForm.cat]||[]).length + COMMON_QUESTIONS.length + 1}개 질문
                  </div>
                )}
              </div>

              {/* 고객 정보 */}
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:10,marginBottom:10}} className="mobile-two">
                <div><Lbl>고객명 *</Lbl><Inp value={consultForm.nm} onChange={e=>setConsultForm(p=>({...p,nm:e.target.value}))} placeholder="고객 이름"/></div>
                <div><Lbl>시술 내용 *</Lbl><Inp value={consultForm.service} onChange={e=>setConsultForm(p=>({...p,service:e.target.value}))} placeholder={`예) ${consultForm.cat} 1차`}/></div>
              </div>
              <div style={{marginBottom:14}}>
                <Lbl>고객에게 보낼 메모 (선택)</Lbl>
                <Inp value={consultForm.memo} onChange={e=>setConsultForm(p=>({...p,memo:e.target.value}))} placeholder="예) 방문 전날까지 작성 부탁드려요 😊"/>
              </div>

              <Btn onClick={createConsult} bg={C.p} style={{width:'100%',padding:'12px',fontSize:14,borderRadius:12}}>
                🔗 상담 링크 생성 + 메시지 복사
              </Btn>
              <div style={{fontSize:11,color:C.tm,marginTop:8,textAlign:'center'}}>
                버튼을 누르면 링크가 포함된 메시지가 자동으로 복사돼요. 카카오톡·문자에 바로 붙여넣기 하세요.
              </div>
            </Card>

            {/* 상담 목록 */}
            <Card>
              <div style={{fontWeight:800,color:C.pd,fontSize:15,marginBottom:12}}>
                상담 목록 <span style={{fontWeight:400,fontSize:12,color:C.tm}}>({consultList.length}건)</span>
              </div>
              {consultList.length===0&&(
                <div style={{padding:'30px 0',textAlign:'center',color:C.tm,fontSize:13}}>
                  <div style={{fontSize:36,marginBottom:8}}>📭</div>
                  아직 상담 기록이 없어요
                </div>
              )}
              <div style={{display:'flex',flexDirection:'column',gap:8}}>
                {consultList.map(c=>{
                  const catIc=BASE_IC[c.cat]||'📋';
                  const qs=c.cat?getConsultQuestions(c.cat):(c.questions||DEFAULT_CONSULT_QUESTIONS);
                  return (
                    <div key={c.id} style={{background:c.submitted?'rgba(107,143,113,.05)':C.cr,border:`1.5px solid ${c.submitted?'#6B8F71':C.pk}`,borderRadius:14,padding:14,transition:'border .2s'}}>
                      {/* 상단 요약 */}
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:8,flexWrap:'wrap',marginBottom:c.submitted?10:0}}>
                        <div style={{display:'flex',alignItems:'center',gap:10}}>
                          <div style={{width:36,height:36,borderRadius:10,background:c.submitted?'rgba(107,143,113,.15)':C.pk,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,flexShrink:0}}>{catIc}</div>
                          <div>
                            <div style={{fontWeight:800,color:C.td,fontSize:14,display:'flex',alignItems:'center',gap:6,flexWrap:'wrap'}}>
                              {c.nm}
                              {c.cat&&<Bdg bg={C.pl} col={C.pd}>{c.cat}</Bdg>}
                              <Bdg bg={c.submitted?'#6B8F71':C.go} col="white">{c.submitted?'✅ 제출됨':'⏳ 대기 중'}</Bdg>
                            </div>
                            <div style={{fontSize:11,color:C.tm,marginTop:3}}>{c.service} · {String(c.createdAt||'').slice(0,10)}</div>
                          </div>
                        </div>
                        <Btn onClick={()=>copyConsultLink(c)} bg={C.cr} col={C.pd} style={{border:`1px solid ${C.pl}`,fontSize:11,padding:'6px 11px',flexShrink:0}}>🔗 링크 재복사</Btn>
                      </div>

                      {/* 제출된 답변 */}
                      {c.submitted&&c.answers&&(
                        <div style={{paddingTop:10,borderTop:`1px dashed ${C.pk}`}}>
                          <div style={{fontWeight:700,color:C.pd,fontSize:12,marginBottom:8}}>고객 작성 내용</div>
                          <div style={{display:'flex',flexDirection:'column',gap:5}}>
                            {qs.filter(q=>q.type!=='agree').map(q=>{
                              const val=c.answers[q.id];
                              if(!val||val==='동의') return null;
                              // showIf 체크
                              if(q.showIf && c.answers[q.showIf.id]!==q.showIf.value) return null;
                              return (
                                <div key={q.id} style={{background:'white',borderRadius:8,padding:'8px 10px',fontSize:12,display:'flex',gap:6,alignItems:'flex-start',flexWrap:'wrap',width:'100%',maxWidth:'100%',overflow:'hidden'}}>
                                  <span style={{color:C.p,fontWeight:800,flex:'1 1 150px',minWidth:0,maxWidth:'100%',fontSize:11,lineHeight:1.45,whiteSpace:'normal',wordBreak:'keep-all',overflowWrap:'anywhere'}}>{q.label}</span>
                                  <span style={{color:C.td,lineHeight:1.55,flex:'1 1 160px',minWidth:0,maxWidth:'100%',whiteSpace:'pre-wrap',wordBreak:'break-word',overflowWrap:'anywhere',textAlign:'left'}}>{String(val)}</span>
                                </div>
                              );
                            })}
                            {c.answers['agree']&&(
                              <div style={{background:'rgba(107,143,113,.1)',borderRadius:8,padding:'7px 10px',fontSize:11,color:'#6B8F71',fontWeight:700}}>✅ 개인정보 수집·이용 동의 완료</div>
                            )}
                          </div>
                          {!c.checked&&(
                            <Btn onClick={()=>{
                              if(!db)return;
                              setDoc(consultRef(c.id),{checked:true},{merge:true}).catch(()=>{});
                            }} bg={C.p} style={{marginTop:10,fontSize:12,padding:'8px 16px'}}>✅ 확인 완료</Btn>
                          )}
                          {c.checked&&(
                            <div style={{marginTop:8,fontSize:11,color:'#6B8F71',fontWeight:700}}>확인 완료 처리됨</div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          </>}

          {/* ── 통계 탭 ── */}
          {dashTab==='stats'&&<>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:16,marginBottom:16}}>
              <Card>
                <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:14}}>📅 월별 시술 건수</div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={monthlyData} margin={{top:5,right:10,left:-20,bottom:5}}>
                    <XAxis dataKey="m" tick={{fontSize:11,fill:C.tm}} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fontSize:11,fill:C.tm}} axisLine={false} tickLine={false}/>
                    <Tooltip contentStyle={{borderRadius:8,border:`1px solid ${C.pk}`,fontSize:12}}/>
                    <Bar dataKey="v" fill={C.p} radius={[6,6,0,0]} name="시술 수"/>
                  </BarChart>
                </ResponsiveContainer>
              </Card>
              <Card>
                <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:14}}>💰 월별 매출</div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={monthlyData} margin={{top:5,right:10,left:-10,bottom:5}}>
                    <XAxis dataKey="m" tick={{fontSize:11,fill:C.tm}} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fontSize:10,fill:C.tm}} axisLine={false} tickLine={false} tickFormatter={v=>v>0?v/10000+'만':'0'}/>
                    <Tooltip contentStyle={{borderRadius:8,border:`1px solid ${C.pk}`,fontSize:12}} formatter={v=>v.toLocaleString()+'원'}/>
                    <Bar dataKey="rev" fill={C.go} radius={[6,6,0,0]} name="매출"/>
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </div>
            <Card style={{marginBottom:16}}>
              <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:14}}>🪷 분야별 시술</div>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={catData} layout="vertical" margin={{top:5,right:10,left:10,bottom:5}}>
                  <XAxis type="number" tick={{fontSize:11,fill:C.tm}} axisLine={false} tickLine={false}/>
                  <YAxis type="category" dataKey="name" tick={{fontSize:11,fill:C.tm}} axisLine={false} tickLine={false} width={70}/>
                  <Tooltip contentStyle={{borderRadius:8,border:`1px solid ${C.pk}`,fontSize:12}}/>
                  <Bar dataKey="value" radius={[0,6,6,0]} name="건수">{catData.map((e,i)=><Cell key={i} fill={e.color}/>)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(120px,1fr))',gap:12}}>
              {allCats.map((c,i)=>{const cnt=shop.recs.filter(r=>r.cat===c).length;const rev=shop.recs.filter(r=>r.cat===c).reduce((a,r)=>a+(r.price||0),0);return cnt>0?(<Card key={c} style={{textAlign:'center',borderTop:`3px solid ${CC[i%CC.length]}`,padding:14}}><div style={{fontSize:20,marginBottom:3}}>{allIC[c]||'✦'}</div><div style={{fontFamily:'Georgia,serif',fontStyle:'italic',fontSize:26,color:CC[i%CC.length],lineHeight:1}}>{cnt}</div><div style={{fontSize:11,fontWeight:700,color:C.td,marginTop:4}}>{c}</div>{rev>0&&<div style={{fontSize:10,color:C.go,marginTop:3}}>{rev.toLocaleString()}원</div>}</Card>):null;})}
            </div>
          </>}

          {/* ── 재방문 탭 ── */}
          {dashTab==='reminders'&&(reminders.length===0
            ?<Card style={{textAlign:'center',padding:48,color:C.tm}}><div style={{fontSize:40,marginBottom:10}}>✅</div><div style={{fontWeight:700,fontSize:15}}>재방문 알림이 없습니다</div></Card>
            :<div style={{display:'flex',flexDirection:'column',gap:10}}>
              {reminders.map(r=>{
                const ov=r.nv<TODAY,d=Math.round((new Date(r.nv)-new Date(TODAY))/86400000);
                return (
                  <Card key={r.id} style={{cursor:'pointer',borderLeft:`4px solid ${ov?C.al:C.go}`,display:'flex',alignItems:'center',gap:14,flexWrap:'wrap'}} onClick={()=>{setSel(r);setScr('detail');}}>
                    <div style={{width:44,height:44,borderRadius:12,background:ov?'rgba(217,67,67,.1)':'rgba(184,153,104,.1)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,flexShrink:0}}>{allIC[r.cat]||'✦'}</div>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,color:C.td,fontSize:14,display:'flex',alignItems:'center',gap:5,flexWrap:'wrap'}}>
                        {r.nm}<Bdg bg={ov?C.al:C.go} col="white">{ov?`D+${Math.abs(d)}`:`D-${d}`}</Bdg>
                        {(r.tags||[]).map(t=><Bdg key={t} bg={TAG_CLR[t]?.bg||C.p} col={TAG_CLR[t]?.col||'white'}>{t}</Bdg>)}
                      </div>
                      <div style={{fontSize:12,color:C.tm,marginTop:3}}>{r.sv} · {r.cat} · 권장일 {r.nv}</div>
                    </div>
                    <Btn onClick={async e=>{e.stopPropagation();await sendCareLink(r,'reminder');}} bg={ov?C.al:C.go} style={{fontSize:11,padding:'6px 12px',flexShrink:0}}>🔔 재방문 안내 복사</Btn>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
        {logoutCfm&&<Confirm msg="로그아웃 하시겠습니까?" onOk={doLogout} onCancel={()=>setLogoutCfm(false)} okLabel="로그아웃" okBg={C.pd}/>}
        {copyBox&&<CopyModal text={copyBox} onClose={()=>setCopyBox('')}/>}
        {toast&&<Toast msg={toast}/>}
      </div>
    );
  }

  /* ══════════════════════════════════════════
     ADD / EDIT
  ══════════════════════════════════════════ */
  if(scr==='add'&&form) return (
    <div style={{minHeight:'100vh',background:C.cr}}>
      <TopBar shopNm={shop?.name} onBack={()=>{setForm(null);setEditId(null);setScr(editId?'detail':'dash');}} title={editId?'기록 수정':'새 시술 기록'}/>
      <div style={{maxWidth:780,margin:'0 auto',padding:'20px 16px'}}>
        {formAlerts.length>0&&<div style={{background:'rgba(217,67,67,.08)',border:`1.5px solid ${C.al}`,borderRadius:14,padding:14,marginBottom:14}}>
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}><span style={{width:24,height:24,borderRadius:'50%',background:C.al,color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:11}}>⚠</span><span style={{color:C.al,fontWeight:700,fontSize:13}}>이 고객의 이전 알러지 기록이 있습니다!</span></div>
          {formAlerts.map((a,i)=><div key={i} style={{background:'white',borderRadius:7,padding:9,fontSize:12,color:C.td,marginBottom:4,borderLeft:`3px solid ${C.al}`}}>{a}</div>)}
        </div>}
        {shop.templates.length>0&&<Card style={{marginBottom:14,border:`1.5px dashed ${C.p}`}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div style={{fontWeight:700,color:C.pd,fontSize:13}}>📋 템플릿 불러오기</div>
            <Btn onClick={()=>setShowTpl(v=>!v)} bg={showTpl?C.pl:C.cr} col={C.pd} style={{border:`1px solid ${C.pl}`,fontSize:12,padding:'5px 12px'}}>{showTpl?'▲ 닫기':'▼ 보기'}</Btn>
          </div>
          {showTpl&&<div style={{marginTop:12,display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:8}}>
            {shop.templates.map(t=>(
              <div key={t.id} onClick={()=>applyTpl(t)} style={{background:C.cr,border:`1px solid ${C.pk}`,borderRadius:10,padding:'10px 14px',cursor:'pointer'}} onMouseEnter={e=>e.currentTarget.style.background=C.pk} onMouseLeave={e=>e.currentTarget.style.background=C.cr}>
                <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4}}><span style={{fontSize:14}}>{allIC[t.cat]||'✦'}</span><span style={{fontWeight:700,color:C.td,fontSize:13}}>{t.name}</span></div>
                <div style={{fontSize:11,color:C.tm}}>{t.cat} · {t.sv}</div>
                {t.price>0&&<div style={{fontSize:11,color:C.go,marginTop:2}}>{t.price.toLocaleString()}원</div>}
              </div>
            ))}
          </div>}
        </Card>}
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:14}}>📋 기본 정보</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>
            <div><Lbl>고객명 *</Lbl><Inp value={form.nm} onChange={e=>setForm(p=>({...p,nm:e.target.value}))} placeholder="고객 이름"/></div>
            <div><Lbl>연락처</Lbl><Inp value={form.ph} onChange={e=>setForm(p=>({...p,ph:e.target.value}))} placeholder="010-0000-0000"/></div>
            <div><Lbl>방문일</Lbl><Inp type="date" value={form.dt} onChange={e=>setForm(p=>({...p,dt:e.target.value}))}/></div>
            <div><Lbl>시술 요약 *</Lbl><Inp value={form.sv} onChange={e=>setForm(p=>({...p,sv:e.target.value}))} placeholder="예) 컷 + 염색"/></div>
            <div><Lbl>다음 방문 권장일</Lbl><Inp type="date" value={form.nv} onChange={e=>setForm(p=>({...p,nv:e.target.value}))}/></div>
            <div><Lbl>시술 금액</Lbl><Inp type="number" value={form.price} onChange={e=>setForm(p=>({...p,price:e.target.value}))} placeholder="예) 80000"/></div>
          </div>
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:12}}>🏷 고객 태그</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
            {TAGS.map(t=>{const on=(form.tags||[]).includes(t);const clr=TAG_CLR[t];return <button key={t} onClick={()=>toggleTag(t)} style={{background:on?clr.bg:'white',color:on?clr.col:C.tm,border:`1.5px solid ${on?clr.bg:C.pk}`,padding:'7px 16px',fontSize:13,borderRadius:999,cursor:'pointer',fontFamily:'inherit',fontWeight:700}}>{t}</button>;})}
          </div>
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:12}}>🪷 시술 분야 & 세부 내역</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:14}}>
            {allCats.map(c=><button key={c} onClick={()=>chCat(c)} style={{background:form.cat===c?C.p:'white',color:form.cat===c?'white':C.tm,border:`1px solid ${form.cat===c?C.p:C.pk}`,padding:'6px 12px',fontSize:12,borderRadius:999,cursor:'pointer',fontFamily:'inherit',fontWeight:700}}>{allIC[c]||'✦'} {c}</button>)}
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>
            {(allFields[form.cat]||[]).map(k=>{const ip=allPROD[form.cat]===k;return <div key={k}><Lbl hl={ip}>{k}{ip&&<span style={{color:C.al,marginLeft:4,fontSize:10}}>★ 알러지 추적</span>}</Lbl><Inp value={form.fields[k]||''} onChange={e=>setForm(p=>({...p,fields:{...p.fields,[k]:e.target.value}}))} placeholder={k} style={ip?{borderColor:C.p,background:'rgba(232,197,192,.18)'}:{}}/></div>;})}
          </div>
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:14}}>📷 시술 전·후 사진</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:14}}>
            <PhotoSlot value={form.before} label="BEFORE" onChange={e=>loadImg('before',e.target.files[0])}/>
            <PhotoSlot value={form.after} label="AFTER" onChange={e=>loadImg('after',e.target.files[0])}/>
          </div>
          {(form.before||form.after)&&<div style={{display:'flex',gap:8,marginTop:8}}>
            {form.before&&<button onClick={()=>setForm(p=>({...p,before:null}))} style={{background:'none',border:'none',color:C.al,fontSize:11,cursor:'pointer',fontFamily:'inherit'}}>✕ BEFORE 삭제</button>}
            {form.after&&<button onClick={()=>setForm(p=>({...p,after:null}))} style={{background:'none',border:'none',color:C.al,fontSize:11,cursor:'pointer',fontFamily:'inherit'}}>✕ AFTER 삭제</button>}
          </div>}
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:12}}>⚠ 알러지 · 메모</div>
          <div style={{marginBottom:12}}><Lbl>알러지·이상반응</Lbl><Inp value={form.al} onChange={e=>setForm(p=>({...p,al:e.target.value}))} placeholder="예) 진정 앰플 A → 발진" style={form.al?{borderColor:C.al}:{}}/></div>
          <Lbl>시술 메모</Lbl><Inp multiline value={form.nt} onChange={e=>setForm(p=>({...p,nt:e.target.value}))} placeholder="특이사항, 고객 요청사항 등" style={{minHeight:60}}/>
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:8}}>✨ 시술 후 안내</div>
          <Inp multiline value={form.afterGuide||''} onChange={e=>setForm(p=>({...p,afterGuide:e.target.value}))} style={{minHeight:90}}/>
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:8}}>🤍 홈케어 안내</div>
          <Inp multiline value={form.hc} onChange={e=>setForm(p=>({...p,hc:e.target.value}))} style={{minHeight:80}}/>
        </Card>
        {!editId&&<Card style={{marginBottom:14,border:`1px dashed ${C.pk}`}}>
          {!savingTpl
            ?<button onClick={()=>setSavingTpl(true)} style={{background:'none',border:'none',color:C.p,fontSize:13,fontWeight:700,cursor:'pointer',fontFamily:'inherit',width:'100%',textAlign:'left'}}>+ 템플릿으로 저장하기</button>
            :<div>
              <div style={{fontWeight:700,color:C.pd,fontSize:13,marginBottom:10}}>📋 템플릿으로 저장</div>
              <div style={{display:'flex',gap:8,alignItems:'center'}}>
                <Inp value={newTpl.name} onChange={e=>setNewTpl(p=>({...p,name:e.target.value}))} placeholder="템플릿 이름" style={{flex:1}}/>
                <Btn onClick={saveAsTpl} bg={C.p} style={{flexShrink:0}}>저장</Btn>
                <Btn onClick={()=>setSavingTpl(false)} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,flexShrink:0}}>취소</Btn>
              </div>
            </div>}
        </Card>}
        <div style={{display:'flex',gap:10}}>
          <Btn onClick={()=>{setForm(null);setEditId(null);setScr(editId?'detail':'dash');}} bg="white" col={C.tm} style={{border:`1px solid ${C.pk}`,flex:1}}>취소</Btn>
          <Btn onClick={doSave} bg={C.p} style={{flex:2,padding:12,fontSize:14,borderRadius:10}}>{editId?'✏ 수정 완료':'💾 기록 저장'}</Btn>
        </div>
      </div>
      {copyBox&&<CopyModal text={copyBox} onClose={()=>setCopyBox('')}/>}
      {toast&&<Toast msg={toast}/>}
    </div>
  );

  /* ══════════════════════════════════════════
     PROFILE
  ══════════════════════════════════════════ */
  if(scr==='profile'&&selCust){
    const cr=custRecs(selCust);
    const allAl=cr.filter(r=>r.al).map(r=>r.al);
    const allProds=[...new Set(cr.flatMap(r=>Object.entries(r.fields).filter(([k])=>allPROD[r.cat]===k).map(([,v])=>v)).filter(Boolean))];
    const totalSpent=cr.reduce((a,r)=>a+(r.price||0),0);
    return (
      <div style={{minHeight:'100vh',background:C.cr}}>
        <TopBar shopNm={shop?.name} onBack={()=>setScr('detail')} title="고객 프로필"/>
        <div style={{maxWidth:780,margin:'0 auto',padding:'20px 16px'}}>
          <div style={{background:`linear-gradient(135deg,${C.pd},${C.p})`,borderRadius:20,padding:'22px 24px',marginBottom:14,display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:12}}>
            <div><div style={{fontSize:22,fontWeight:700,color:'white',marginBottom:3}}>{selCust.nm}</div><div style={{color:C.pl,fontSize:13}}>{selCust.ph}</div></div>
            <div style={{display:'flex',gap:10}}>
              {[{l:'총 방문',v:cr.length},{l:'알러지',v:allAl.length},{l:'누적 매출',v:totalSpent>0?Math.round(totalSpent/10000)+'만원':'-'}].map((s,i)=>(
                <div key={i} style={{background:'rgba(255,255,255,.15)',borderRadius:12,padding:'10px 14px',textAlign:'center'}}>
                  <div style={{fontFamily:'Georgia,serif',fontStyle:'italic',fontSize:20,lineHeight:1,color:'white'}}>{s.v}</div>
                  <div style={{fontSize:10,color:C.pl,fontWeight:700,marginTop:3}}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>
          {allAl.length>0&&<Card style={{marginBottom:14,borderLeft:`4px solid ${C.al}`}}>
            <div style={{fontWeight:700,color:C.al,fontSize:13,marginBottom:8}}>⚠ 알러지 이력</div>
            {allAl.map((a,i)=><div key={i} style={{background:'rgba(217,67,67,.06)',borderRadius:7,padding:9,fontSize:12,color:C.td,marginBottom:5}}>{a}</div>)}
          </Card>}
          {allProds.length>0&&<Card style={{marginBottom:14}}>
            <div style={{fontWeight:700,color:C.pd,fontSize:13,marginBottom:8}}>📦 사용 제품 이력</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:6}}>{allProds.map((p,i)=><span key={i} style={{background:C.pk,color:C.pd,fontSize:11,fontWeight:700,padding:'4px 10px',borderRadius:999}}>{p}</span>)}</div>
          </Card>}
          <div style={{fontWeight:700,color:C.pd,fontSize:13,marginBottom:10}}>방문 이력 ({cr.length}건)</div>
          {cr.map((r,i)=>(
            <div key={r.id} style={{display:'flex',gap:12,marginBottom:10,cursor:'pointer'}} onClick={()=>{setSel(r);setScr('detail');}}>
              <div style={{display:'flex',flexDirection:'column',alignItems:'center',flexShrink:0}}>
                <div style={{width:32,height:32,borderRadius:'50%',background:C.p,color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:14}}>{allIC[r.cat]||'✦'}</div>
                {i<cr.length-1&&<div style={{width:2,flex:1,background:C.pk,margin:'4px 0',minHeight:10}}/>}
              </div>
              <Card style={{flex:1,padding:13,marginBottom:0}}>
                <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:6}}>
                  <div>
                    <div style={{fontWeight:700,color:C.td,fontSize:13}}>{r.sv}</div>
                    <div style={{fontSize:11,color:C.tm,marginTop:2}}>{r.cat} · {r.dt}{r.price?' · '+r.price.toLocaleString()+'원':''}</div>
                  </div>
                  <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                    {(r.tags||[]).map(t=><Bdg key={t} bg={TAG_CLR[t]?.bg||C.p} col={TAG_CLR[t]?.col||'white'}>{t}</Bdg>)}
                    {r.al&&<Bdg bg={C.al} col="white">⚠알러지</Bdg>}
                  </div>
                </div>
              </Card>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ══════════════════════════════════════════
     DETAIL
  ══════════════════════════════════════════ */
  if(scr==='detail'&&sel){
    const alerts=prevAl(sel);
    const hasAl=sel.al||alerts.length>0;
    const cCount=shop.recs.filter(r=>r.ph===sel.ph).length;
    const shareMsg=makeCareMsg(sel);
    return (
      <div style={{minHeight:'100vh',background:C.cr}}>
        <TopBar shopNm={shop?.name} onBack={()=>setScr('dash')} title="기록 상세" right={<>
          <Btn onClick={()=>{setSelCust({nm:sel.nm,ph:sel.ph});setScr('profile');}} bg={C.cr} col={C.pd} style={{border:`1px solid ${C.pl}`,fontSize:12,padding:'6px 11px'}}>👤 이력({cCount})</Btn>
          <Btn onClick={()=>startEdit(sel)} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,fontSize:12,padding:'6px 11px'}}>✏ 수정</Btn>
          <Btn onClick={()=>setDelId(sel.id)} bg="rgba(217,67,67,.1)" col={C.al} style={{border:`1px solid ${C.al}`,fontSize:12,padding:'6px 11px'}}>🗑 삭제</Btn>
        </>}/>
        <div style={{maxWidth:780,margin:'0 auto',padding:'20px 16px'}}>
          {hasAl&&<div style={{background:'rgba(217,67,67,.08)',border:`1.5px solid ${C.al}`,borderRadius:14,padding:14,marginBottom:14}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}><span style={{width:24,height:24,borderRadius:'50%',background:C.al,color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:11}}>⚠</span><span style={{color:C.al,fontWeight:700,fontSize:14}}>알러지 경고</span></div>
            {sel.al&&<div style={{background:'white',borderRadius:8,padding:10,fontSize:12,color:C.td,marginBottom:5,borderLeft:`3px solid ${C.al}`}}><b>이번:</b> {sel.al}</div>}
            {alerts.map((a,i)=><div key={i} style={{background:'white',borderRadius:8,padding:10,fontSize:12,color:C.td,marginBottom:5,borderLeft:`3px solid ${C.al}`}}><b>이전:</b> {a}</div>)}
          </div>}
          <Card style={{marginBottom:14}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:10}}>
              <div><div style={{fontSize:22,fontWeight:700,color:C.td,marginBottom:3}}>{sel.nm}</div><div style={{color:C.tm,fontSize:13}}>{sel.ph}</div></div>
              <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
                <Bdg bg={C.pl} col={C.pd}>{allIC[sel.cat]||'✦'} {sel.cat}</Bdg>
                <Bdg bg={C.cr} col={C.tm}>{sel.dt}</Bdg>
                {(sel.tags||[]).map(t=><Bdg key={t} bg={TAG_CLR[t]?.bg||C.p} col={TAG_CLR[t]?.col||'white'}>{t}</Bdg>)}
              </div>
            </div>
            <div style={{marginTop:12,paddingTop:12,borderTop:`1px solid ${C.pk}`,display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}}>
              <div style={{fontSize:15,fontWeight:700,color:C.td}}>{sel.sv}</div>
              {sel.price>0&&<div style={{fontFamily:'Georgia,serif',fontStyle:'italic',fontSize:20,color:C.go,fontWeight:700}}>{sel.price.toLocaleString()}원</div>}
            </div>
          </Card>
          {(sel.before||sel.after)&&<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:14}}>
            {[['before',C.pl,C.pd,'BEFORE'],['after',`linear-gradient(135deg,${C.pd},${C.p})`,'white','AFTER']].map(([key,bg,col,label])=>(
              <div key={key} style={{borderRadius:14,aspectRatio:'1',overflow:'hidden',background:bg,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',color:col,position:'relative'}}>
                {sel[key]?<img src={sel[key]} alt={label} style={{width:'100%',height:'100%',objectFit:'cover',position:'absolute',inset:0}}/>:<><div style={{fontSize:22,marginBottom:5}}>📷</div><div style={{fontSize:10,fontWeight:700,letterSpacing:'.2em'}}>{label}</div></>}
              </div>
            ))}
          </div>}
          <Card style={{marginBottom:14}}>
            <div style={{fontWeight:700,color:C.pd,fontSize:13,marginBottom:10}}>시술 세부 내역</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:8}}>
              {Object.entries(sel.fields).filter(([,v])=>v).map(([k,v])=>{const ip=allPROD[sel.cat]===k;return <div key={k} style={{background:ip?'rgba(232,197,192,.25)':C.cr,borderRadius:8,padding:10,borderLeft:`3px solid ${ip?C.p:C.pk}`}}><div style={{fontSize:10,color:ip?C.p:C.tm,fontWeight:700,marginBottom:2}}>{k}{ip&&' ★'}</div><div style={{fontSize:13,color:C.td,fontWeight:600}}>{v}</div></div>;})}
            </div>
          </Card>
          {sel.nt&&<Card style={{marginBottom:14}}><div style={{fontWeight:700,color:C.pd,fontSize:13,marginBottom:8}}>📝 메모</div><p style={{fontSize:13,color:C.td,lineHeight:1.7}}>{sel.nt}</p></Card>}
          {getAfterGuide(sel)&&<Card style={{marginBottom:14}}><div style={{fontWeight:700,color:C.pd,fontSize:13,marginBottom:8}}>✨ 시술 후 안내</div><p style={{fontSize:13,color:C.td,lineHeight:1.9,whiteSpace:'pre-line'}}>{getAfterGuide(sel)}</p></Card>}
          {sel.hc&&<Card style={{marginBottom:14}}><div style={{fontWeight:700,color:C.pd,fontSize:13,marginBottom:8}}>🤍 홈케어 안내</div><p style={{fontSize:13,color:C.td,lineHeight:1.9,whiteSpace:'pre-line'}}>{sel.hc}</p></Card>}
          {sel.nv&&<Card style={{marginBottom:14,background:C.pd}}><div style={{color:C.pl,fontSize:10,fontWeight:700,letterSpacing:'.15em',marginBottom:4}}>다음 방문 권장일</div><div style={{color:'white',fontSize:17,fontWeight:700}}>{sel.nv}</div></Card>}
          <Card style={{border:`2px solid ${C.pl}`,background:C.pk}}>
            <div style={{fontWeight:700,color:C.pd,fontSize:14,marginBottom:4}}>🔗 고객에게 케어링크 복사</div>
            <div style={{fontSize:11,color:C.tm,marginBottom:12}}>아래 문구 전체를 복사해서 고객에게 보내세요 (카카오톡, 문자 모두 OK)</div>
            <div style={{background:'white',border:`1px solid ${C.pl}`,borderRadius:10,padding:14,fontSize:13,color:C.td,lineHeight:1.8,whiteSpace:'pre-line',marginBottom:12}}>{shareMsg}</div>
            <Btn onClick={async()=>sendCareLink(sel)} bg={C.p} style={{width:'100%',padding:12,fontSize:14,fontWeight:700,borderRadius:10}}>🔗 케어링크 안내 문구 복사</Btn>
            <div style={{marginTop:8,fontSize:11,color:C.tm,textAlign:'center'}}>복사 후 카카오톡·문자에 바로 붙여넣기 하세요</div>
          </Card>
        </div>
        {delId&&<Confirm msg={`'${sel.nm}' 고객의 이 기록을 삭제합니다.`} onOk={()=>doDelete(delId)} onCancel={()=>setDelId(null)}/>}
        {copyBox&&<CopyModal text={copyBox} onClose={()=>setCopyBox('')}/>}
        {toast&&<Toast msg={toast}/>}
      </div>
    );
  }

  /* ══════════════════════════════════════════
     SETTINGS
  ══════════════════════════════════════════ */
  if(scr==='settings') return (
    <div style={{minHeight:'100vh',background:C.cr}}>
      <TopBar shopNm={shop?.name} onBack={()=>setScr('dash')} title="설정"/>
      <div style={{maxWidth:780,margin:'0 auto',padding:'20px 16px'}}>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:4}}>📋 시술 템플릿 관리</div>
          <div style={{fontSize:12,color:C.tm,marginBottom:16}}>자주 쓰는 시술을 저장해두고 새 기록에서 불러오세요</div>
          {shop.templates.length===0&&<div style={{background:C.cr,borderRadius:10,padding:20,textAlign:'center',color:C.tm,fontSize:13,marginBottom:12}}>저장된 템플릿이 없습니다.<br/>새 기록 작성 화면에서 저장할 수 있어요.</div>}
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {shop.templates.map(t=>(
              <div key={t.id} style={{background:C.cr,border:`1px solid ${C.pk}`,borderRadius:12,padding:'12px 16px',display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
                <div style={{width:36,height:36,borderRadius:10,background:C.pl,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,flexShrink:0}}>{allIC[t.cat]||'✦'}</div>
                <div style={{flex:1}}><div style={{fontWeight:700,color:C.td,fontSize:14}}>{t.name}</div><div style={{fontSize:11,color:C.tm,marginTop:2}}>{t.cat} · {t.sv}{t.price>0?' · '+t.price.toLocaleString()+'원':''}</div></div>
                <Btn onClick={()=>setDelTplId(t.id)} bg="rgba(217,67,67,.1)" col={C.al} style={{border:`1px solid ${C.al}`,fontSize:12,padding:'5px 11px'}}>🗑 삭제</Btn>
              </div>
            ))}
          </div>
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:4}}>💆 시술 분야 관리</div>
          <div style={{fontSize:12,color:C.tm,marginBottom:14}}>기본 7개 외 새 시술을 추가할 수 있어요</div>
          {shop.customCats.length>0&&<div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:16}}>
            {shop.customCats.map(c=>(
              <div key={c.name} style={{display:'flex',alignItems:'center',gap:5,background:'white',border:`1.5px solid ${C.p}`,borderRadius:999,padding:'5px 12px'}}>
                <span>{c.icon}</span><span style={{fontSize:12,color:C.td,fontWeight:700}}>{c.name}</span>
                <button onClick={()=>setDelCatNm(c.name)} style={{background:'none',border:'none',color:C.al,fontSize:13,cursor:'pointer',padding:'0 0 0 4px'}}>✕</button>
              </div>
            ))}
          </div>}
          <div style={{background:C.cr,border:`1.5px dashed ${C.p}`,borderRadius:14,padding:16}}>
            <div style={{fontWeight:700,color:C.pd,fontSize:13,marginBottom:10}}>＋ 새 시술 추가</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:5,marginBottom:10}}>
              {EMOJIS.map(e=><button key={e} onClick={()=>setNewCat(p=>({...p,icon:e}))} style={{width:34,height:34,borderRadius:7,border:`2px solid ${newCat.icon===e?C.p:C.pk}`,background:newCat.icon===e?C.pl:'white',fontSize:17,cursor:'pointer'}}>{e}</button>)}
            </div>
            <div style={{display:'flex',gap:8}}>
              <Inp value={newCat.name} onChange={e=>setNewCat(p=>({...p,name:e.target.value}))} placeholder="시술 이름 (예: 두피 케어)"/>
              <Btn onClick={addCat} bg={C.p} style={{flexShrink:0}}>추가</Btn>
            </div>
          </div>
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:4}}>✨ 시술 후 안내 기본 문구</div>
          <div style={{fontSize:12,color:C.tm,marginBottom:14}}>고객 링크에 먼저 보이는 주의사항 문구예요</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:12}}>
            {allCats.map(c=><button key={c} onClick={()=>setSCat(c)} style={{background:sCat===c?C.p:'white',color:sCat===c?'white':C.tm,border:`1px solid ${sCat===c?C.p:C.pk}`,padding:'6px 12px',fontSize:12,borderRadius:999,cursor:'pointer',fontFamily:'inherit',fontWeight:700}}>{allIC[c]||'✦'} {c}</button>)}
          </div>
          <Inp multiline value={(shop.afterTpl&&shop.afterTpl[sCat])||AFTER0[sCat]||''} onChange={e=>upd(s=>({...s,afterTpl:{...(s.afterTpl||AFTER0),[sCat]:e.target.value}}))} style={{minHeight:100}}/>
          {AFTER0[sCat]&&<div style={{marginTop:8}}><Btn onClick={()=>upd(s=>({...s,afterTpl:{...(s.afterTpl||AFTER0),[sCat]:AFTER0[sCat]}}))} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,fontSize:12}}>↩ 기본값 복원</Btn></div>}
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:4}}>🤍 홈케어 기본 문구</div>
          <div style={{fontSize:12,color:C.tm,marginBottom:14}}>고객이 집에서 관리할 때 보는 문구예요</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:12}}>
            {allCats.map(c=><button key={c} onClick={()=>setSCat(c)} style={{background:sCat===c?C.p:'white',color:sCat===c?'white':C.tm,border:`1px solid ${sCat===c?C.p:C.pk}`,padding:'6px 12px',fontSize:12,borderRadius:999,cursor:'pointer',fontFamily:'inherit',fontWeight:700}}>{allIC[c]||'✦'} {c}</button>)}
          </div>
          <Inp multiline value={(shop.hcTpl&&shop.hcTpl[sCat])||HC0[sCat]||''} onChange={e=>upd(s=>({...s,hcTpl:{...(s.hcTpl||HC0),[sCat]:e.target.value}}))} style={{minHeight:100}}/>
          {HC0[sCat]&&<div style={{marginTop:8}}><Btn onClick={()=>upd(s=>({...s,hcTpl:{...(s.hcTpl||HC0),[sCat]:HC0[sCat]}}))} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,fontSize:12}}>↩ 기본값 복원</Btn></div>}
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:4}}>🔐 비밀번호 변경</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:10}}>
            <div><Lbl>현재 비밀번호</Lbl><PwInp value={ownerPwForm.old} onChange={e=>setOwnerPwForm(p=>({...p,old:e.target.value}))} placeholder="현재 비밀번호"/></div>
            <div><Lbl>새 비밀번호</Lbl><PwInp value={ownerPwForm.next} onChange={e=>setOwnerPwForm(p=>({...p,next:e.target.value}))} placeholder="새 비밀번호"/></div>
            <div><Lbl>확인</Lbl><PwInp value={ownerPwForm.next2} onChange={e=>setOwnerPwForm(p=>({...p,next2:e.target.value}))} placeholder="한 번 더"/></div>
          </div>
          <Btn onClick={changeOwnerPw} bg={C.pd} style={{marginTop:12}}>비밀번호 변경</Btn>
        </Card>
        <Card style={{marginBottom:14}}>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:4}}>☁️ 클라우드 상태</div>
          <div style={{fontSize:12,color:C.tm,marginBottom:10}}>{cloudStatus} {firebaseReady?`(${firebaseConfig.projectId})`:'(환경변수 없음)'}</div>
          <Btn onClick={async()=>{
            if(!db){showT('Firebase 연결 안됨');return;}
            try{
              await setDoc(doc(db,'cl_test','ping'),{ts:nowISO()},{merge:true});
              const s=await getDoc(doc(db,'cl_test','ping'));
              if(s.exists())showT('✅ Firebase 저장 테스트 성공!');
              else showT('⚠️ 저장 후 읽기 실패');
            }catch(e){showT('❌ Firebase 오류: '+e.message);}
          }} bg={C.cr} col={C.tm} style={{border:`1px solid ${C.pk}`,fontSize:12}}>Firebase 저장 테스트</Btn>
        </Card>
        <Card>
          <div style={{fontWeight:700,color:C.pd,fontSize:15,marginBottom:12}}>⚙ 데이터 관리</div>
          <Btn onClick={()=>setResetCfm(true)} bg="rgba(217,67,67,.1)" col={C.al} style={{border:`1px solid ${C.al}`,fontSize:12}}>🗑 전체 고객 기록 초기화</Btn>
        </Card>
      </div>
      {delTplId&&<Confirm msg="이 템플릿을 삭제합니다." onOk={()=>deleteTpl(delTplId)} onCancel={()=>setDelTplId(null)}/>}
      {delCatNm&&<Confirm msg={`'${delCatNm}' 시술을 삭제합니다.`} onOk={()=>delCat(delCatNm)} onCancel={()=>setDelCatNm(null)}/>}
      {resetCfm&&<Confirm msg="전체 고객 기록이 삭제됩니다. 복구할 수 없습니다." onOk={()=>{upd(s=>({...s,recs:[]}));setResetCfm(false);showT('초기화 완료');}} onCancel={()=>setResetCfm(false)}/>}
      {copyBox&&<CopyModal text={copyBox} onClose={()=>setCopyBox('')}/>}
      {toast&&<Toast msg={toast}/>}
    </div>
  );

  return null;
}

export default function App(){
  return <CareLinkErrorBoundary><AppCore/></CareLinkErrorBoundary>;
}