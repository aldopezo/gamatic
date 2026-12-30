import { useState, useEffect, useCallback, useRef, useMemo, Fragment } from "react";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://nhtnwwhclseiaaobroro.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5odG53d2hjbHNlaWFhb2Jyb3JvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExMTc4MzQsImV4cCI6MjA5NjY5MzgzNH0.0VidMtsSnpibPZ0WLgORmDIYxVTTtBYh74joIUUtga8";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const CLAVES = { admin:"123", abastecedor:"", almacenero:"" }; // legacy, no usado


const fmt=(n)=>`S/ ${Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const today=()=>new Date().toISOString().split("T")[0];
// Fecha y hora LOCAL (today() usa UTC y en Perú cambia de día a las 7pm)
const ahoraLocal=()=>{const d=new Date();const p=n=>String(n).padStart(2,"0");return{fecha:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`,hora:`${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`};};
// ventas_atento sin el detalle de transacciones (pesado) para no cargarlo en cada recarga
const COLS_ATENTO='id,maquina_id,maquina_nombre,fecha,comercio,usuario_id,usuario_nombre,planograma_id,total_ventas,total_ingreso,total_canceladas,total_errores,pago_efectivo,pago_yape,pago_tarjeta,ingreso_efectivo,ingreso_yape,ingreso_tarjeta,ventas_por_producto,num_desde,num_hasta,desde,hasta,created_at';
const objToArr=(o)=>Array.isArray(o)?o:(o?Object.values(o):[]);
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const mesActual=()=>new Date().toISOString().slice(0,7);
const MESES=["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const nombreMes=(ym)=>{if(!ym)return"";const[y,m]=ym.split("-");return`${MESES[parseInt(m)-1]} ${y}`;};
const mesDesFecha=(f)=>f?f.slice(0,7):"";

const Icon=({name,size=18})=>{
  const paths={
    machine:"M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm7 4v6m-3-3h6",
    product:"M20 7H4a2 2 0 00-2 2v6a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zm-10 5H6m4 0h4",
    supplier:"M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
    stock:"M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0H4",
    transfer:"M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4",
    money:"M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    chart:"M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
    logout:"M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
    plus:"M12 4v16m8-8H4",
    trash:"M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
    location:"M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z",
    trend:"M13 7h8m0 0v8m0-8l-8 8-4-4-6 6",
    alert:"M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
    spin:"M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z",
    edit:"M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z",
    calendar:"M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
    tag:"M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z",
    menu:"M4 6h16M4 12h16M4 18h16",
    close:"M6 18L18 6M6 6l12 12",
    chevL:"M15 19l-7-7 7-7",
    chevR:"M9 5l7 7-7 7",
    bolt:"M13 10V3L4 14h7v7l9-11h-7z",
    lock:"M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z",
    filter:"M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z",
    suggest:"M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z",
    return2:"M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 2 2 2-2 2 2 2-2 4 2z",
    pricetag:"M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z",
    layers:"M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
    coin:"M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    personal:"M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
    users:"M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
    pricelist:"M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
    coffee:"M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8zm4-7v3M12 1v3M8 1v3",
    camera:"M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2zM12 17a4 4 0 100-8 4 4 0 000 8z",
    wrench:"M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z",
    trophy:"M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
    kit:"M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
};

const Logo=()=>(
  <div style={{display:"flex",alignItems:"center",gap:8}}>
    <svg width="32" height="32" viewBox="0 0 100 100" fill="none">
      <rect x="10" y="5" width="58" height="78" rx="6" stroke="#f59e0b" strokeWidth="5" fill="none"/>
      <rect x="18" y="14" width="18" height="16" rx="2" fill="#f59e0b"/>
      <rect x="42" y="14" width="18" height="16" rx="2" fill="#f59e0b"/>
      <rect x="18" y="35" width="18" height="16" rx="2" fill="#f59e0b"/>
      <rect x="42" y="35" width="18" height="16" rx="2" fill="#f59e0b"/>
      <rect x="18" y="56" width="42" height="7" rx="2" fill="#f59e0b"/>
      <rect x="18" y="67" width="42" height="12" rx="2" fill="#f59e0b" opacity="0.4"/>
      <circle cx="39" cy="93" r="5" fill="#f59e0b"/>
      <path d="M20 93 Q39 100 58 93" stroke="#f59e0b" strokeWidth="4" fill="none" strokeLinecap="round"/>
    </svg>
    <span style={{fontWeight:900,fontSize:20,color:"#f59e0b",letterSpacing:2,fontFamily:"Arial Black,sans-serif",whiteSpace:"nowrap"}}>GAMATIC</span>
  </div>
);

const css=`
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
  :root{--bg:#ffffff;--surface:#ffffff;--surface2:#fffbf0;--border:rgba(245,158,11,.25);--accent:#f59e0b;--accent2:#f59e0b;--green:#10b981;--red:#ef4444;--text:#1a1a1a;--muted:#888;--radius:12px;}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'DM Sans',sans-serif;background:var(--bg);color:var(--text);min-height:100vh}
  h1,h2,h3,h4{font-family:'Syne',sans-serif}
  .app{display:flex;min-height:100vh;position:relative}
  .sidebar{width:240px;background:#111827;border-right:2px solid #f59e0b;display:flex;flex-direction:column;flex-shrink:0;z-index:50}
  .sidebar-logo{padding:18px 16px 14px;border-bottom:1px solid #1e2d45;display:flex;align-items:center;justify-content:space-between;min-height:64px}
  .sidebar-role{margin:10px 12px;background:#1a2235;border-radius:8px;padding:7px 11px;font-size:11px;color:#64748b;display:flex;align-items:center;gap:6px}
  .sidebar-role span{color:var(--accent);font-weight:600}
  .nav{flex:1;padding:6px 0;overflow-y:auto}
  .nav-item{display:flex;align-items:center;gap:10px;padding:10px 18px;cursor:pointer;color:#64748b;font-size:13px;font-weight:500;transition:all .15s;border-left:3px solid transparent;white-space:nowrap;overflow:hidden}
  .nav-item:hover{color:#f1f5f9;background:#1a2235}
  .nav-item.active{color:var(--accent);background:rgba(245,158,11,.12);border-left-color:var(--accent)}
  .nav-section{padding:12px 18px 4px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#374151;font-weight:600}
  .logout-btn{padding:14px 18px;border-top:1px solid #1e2d45;display:flex;align-items:center;gap:10px;cursor:pointer;color:#64748b;font-size:13px;transition:color .15s}
  .logout-btn:hover{color:var(--red)}
  .sidebar-overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:49}
  .main{flex:1;display:flex;flex-direction:column;overflow:hidden;min-width:0}
  .topbar{padding:0 16px;background:#111827;border-bottom:2px solid #f59e0b;display:flex;align-items:center;justify-content:space-between;height:56px;gap:10px}
  .topbar h1{font-size:16px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#f1f5f9}
  .topbar-date{font-size:11px;color:#64748b;white-space:nowrap;display:none}
  .hamburger{background:none;border:none;color:var(--muted);cursor:pointer;padding:6px;border-radius:8px;flex-shrink:0}
  .content{flex:1;padding:16px;overflow-y:auto}
  .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(172px,1fr));gap:11px;margin-bottom:16px}
  .card{background:#ffffff;border:1px solid rgba(245,158,11,.25);border-radius:var(--radius);padding:14px;box-shadow:0 2px 8px rgba(245,158,11,.08)}
  .card-label{font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.07em;margin-bottom:6px}
  .card-value{font-size:19px;font-family:'Syne',sans-serif;font-weight:700;white-space:nowrap;letter-spacing:-.01em}
  .card-value.green{color:var(--green)}.card-value.amber{color:var(--accent)}.card-value.blue{color:var(--accent2)}.card-value.red{color:var(--red)}
  .card-sub{font-size:11px;color:var(--muted);margin-top:3px}
  .section{background:#ffffff;border:1px solid rgba(245,158,11,.25);border-radius:var(--radius);margin-bottom:16px;overflow:hidden;box-shadow:0 2px 8px rgba(245,158,11,.06)}
  .section-header{padding:12px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(245,158,11,.2);flex-wrap:wrap;gap:8px}
  .section-header h3{font-size:13px;font-weight:700}
  .table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
  table{width:100%;border-collapse:collapse;font-size:12px;min-width:460px}
  th{text-align:left;padding:8px 14px;font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--accent);background:#fffbf0;border-bottom:1px solid rgba(245,158,11,.2)}
  td{padding:10px 14px;border-bottom:1px solid rgba(245,158,11,.1);color:var(--text)}
  tr:last-child td{border-bottom:none}
  tr:hover td{background:rgba(255,255,255,.02)}
  .badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:20px;font-size:10px;font-weight:600}
  .badge.green{background:rgba(16,185,129,.15);color:var(--green)}
  .badge.red{background:rgba(239,68,68,.15);color:var(--red)}
  .badge.amber{background:rgba(245,158,11,.15);color:var(--accent)}
  .badge.blue{background:rgba(59,130,246,.15);color:var(--accent2)}
  .btn{display:inline-flex;align-items:center;gap:5px;padding:7px 13px;border-radius:8px;border:none;cursor:pointer;font-size:12px;font-weight:600;font-family:'DM Sans',sans-serif;transition:all .15s}
  .btn-primary{background:var(--accent);color:#000}.btn-primary:hover{background:#d97706}
  .btn-secondary{background:var(--surface2);color:var(--text);border:1px solid var(--border)}.btn-secondary:hover{background:var(--border)}
  .btn-danger{background:rgba(239,68,68,.15);color:var(--red)}.btn-danger:hover{background:rgba(239,68,68,.28)}
  .btn-sm{padding:3px 9px;font-size:11px}
  .tabbar{display:flex;gap:4px;padding:4px;background:#fff7e6;border:1px solid rgba(245,158,11,.3);border-radius:14px;overflow-x:auto;max-width:100%;width:fit-content;margin-bottom:16px;scrollbar-width:none}
  .tabbar::-webkit-scrollbar{display:none}
  .tab-pill{border:none;background:transparent;padding:9px 16px;border-radius:10px;font-family:'DM Sans',sans-serif;font-weight:600;font-size:13px;color:#6b7280;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:7px;transition:background .15s,color .15s,box-shadow .15s}
  .tab-pill:hover{background:rgba(245,158,11,.16);color:#1a1a1a}
  .tab-pill.active{background:var(--accent);color:#111827;font-weight:700;box-shadow:0 2px 8px rgba(245,158,11,.45)}
  .tab-badge{background:#111827;color:#fff;border-radius:10px;padding:1px 7px;font-size:10px;font-weight:800;line-height:1.5}
  .tab-pill.active .tab-badge{background:#fff;color:#111827}
  @media(max-width:640px){.tabbar{width:100%}.tab-pill{padding:8px 13px;font-size:12px}}
  .modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.75);display:flex;align-items:flex-end;justify-content:center;z-index:100;backdrop-filter:blur(4px)}
  .modal{background:#ffffff;border:1px solid rgba(245,158,11,.3);border-radius:16px 16px 0 0;padding:22px 20px;width:100%;max-width:560px;max-height:92vh;overflow-y:auto}
  .modal h3{font-size:16px;font-weight:700;margin-bottom:16px}
  .form-group{margin-bottom:12px}
  .form-group label{display:block;font-size:10px;font-weight:600;color:var(--muted);margin-bottom:4px;text-transform:uppercase;letter-spacing:.05em}
  .form-group input,.form-group select{width:100%;padding:9px 12px;background:#ffffff;border:1px solid rgba(245,158,11,.3);border-radius:8px;color:var(--text);font-size:14px;font-family:'DM Sans',sans-serif;outline:none;transition:border-color .15s}
  .form-group input:focus,.form-group select:focus{border-color:var(--accent)}
  .form-group select option{background:var(--surface2)}
  .form-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .inp-s{padding:7px 10px;background:#fff;border:1px solid rgba(245,158,11,.35);border-radius:8px;color:var(--text);font-size:13px;font-family:'DM Sans',sans-serif;outline:none;transition:border-color .15s,box-shadow .15s}
  .inp-s:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(245,158,11,.15)}
  select.inp-s{padding-right:26px;cursor:pointer}
  .pres-inp{display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid rgba(245,158,11,.35);border-radius:8px;padding:0 10px;width:140px}
  .pres-inp:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px rgba(245,158,11,.15)}
  .pres-inp span{font-size:12px;color:var(--muted);font-weight:600}
  .pres-inp input{border:none;outline:none;background:transparent;width:100%;padding:8px 0;font-size:14px;font-weight:600;font-family:'DM Sans',sans-serif;color:var(--text);text-align:right}
  .pres-inp input::placeholder{font-weight:400;color:var(--muted);font-size:12px}
  .modal-actions{display:flex;gap:9px;justify-content:flex-end;margin-top:16px}
  .prod-row{display:grid;grid-template-columns:1fr 80px 32px;gap:7px;align-items:center;margin-bottom:7px}
  .prod-row select,.prod-row input{padding:8px 9px;background:var(--surface2);border:1px solid var(--border);border-radius:7px;color:var(--text);font-size:12px;font-family:'DM Sans',sans-serif;outline:none;width:100%}
  .prod-row select:focus,.prod-row input:focus{border-color:var(--accent)}
  .add-prod-btn{background:rgba(245,158,11,.12);border:1px dashed var(--accent);border-radius:8px;padding:7px;color:var(--accent);cursor:pointer;font-size:12px;font-weight:600;width:100%;display:flex;align-items:center;justify-content:center;gap:5px}
  /* LOGIN mejorado */
  .login-screen{min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0a0e1a;padding:20px}
  .login-card{background:#111827;border:1px solid #1e2d45;border-radius:20px;padding:32px 28px;width:100%;max-width:480px}
  .login-logo{text-align:center;margin-bottom:24px}
  .login-logo p{color:#64748b;font-size:13px;margin-top:8px}
  .role-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px}
  .role-card{padding:18px 12px;border:2px solid #1e2d45;border-radius:14px;cursor:pointer;text-align:center;transition:all .15s;display:flex;flex-direction:column;align-items:center;gap:6px;background:#1a2235}
  .role-card:hover{border-color:var(--accent);background:rgba(245,158,11,.1)}
  .role-card.selected{border-color:var(--accent);background:rgba(245,158,11,.15)}
  .role-card .role-icon{font-size:28px;line-height:1}
  .role-card h4{font-size:13px;font-weight:700;color:#f1f5f9;white-space:nowrap}
  .role-card p{font-size:10px;color:#64748b;line-height:1.3}
  @media(max-width:500px){
    .role-grid{grid-template-columns:1fr;gap:10px}
    .role-card{flex-direction:row;padding:14px 18px;text-align:left;gap:16px;align-items:center}
    .role-card .role-icon{font-size:34px;flex-shrink:0}
    .role-card h4{font-size:15px;margin-bottom:2px}
    .role-card p{font-size:12px}
    .login-card{padding:28px 20px}
  }
  .mes-nav{display:flex;align-items:center;gap:10px;background:#fffbf0;border:1px solid rgba(245,158,11,.3);border-radius:10px;padding:6px 12px;margin-bottom:16px}
  .mes-nav span{font-weight:700;font-size:13px;flex:1;text-align:center}
  .mes-nav button{background:none;border:none;color:var(--muted);cursor:pointer;padding:4px;border-radius:6px;display:flex}
  .mes-nav button:hover{background:var(--border);color:var(--text)}
  .filtro-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;padding:10px 14px;background:#fffbf0;border-radius:10px;border:1px solid rgba(245,158,11,.25)}
  .filtro-bar select,.filtro-bar input{padding:6px 10px;background:var(--surface);border:1px solid var(--border);border-radius:7px;color:var(--text);font-size:12px;font-family:'DM Sans',sans-serif;outline:none}
  .filtro-bar select:focus,.filtro-bar input:focus{border-color:var(--accent)}
  .filtro-label{font-size:11px;color:var(--muted);font-weight:600;display:flex;align-items:center;gap:4px}
  .profit-card{border-radius:var(--radius);padding:16px;margin-bottom:12px}
  .profit-positive{background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.3)}
  .profit-negative{background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3)}
  .profit-neutral{background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.3)}
  .alert-box{background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.25);border-radius:10px;padding:10px 14px;display:flex;align-items:center;gap:8px;color:var(--red);font-size:12px;margin-bottom:12px}
  .loading{display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;gap:16px;background:#0a0e1a}
  .login-card .form-group input,.login-card .form-group select{background:#1a2235;border-color:#1e2d45;color:#f1f5f9}
  .login-card .form-group label{color:#64748b}
  .loading p{color:#64748b;font-size:14px}
  .spinner{animation:spin 1s linear infinite;color:var(--accent)}
  @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  .syncing{position:fixed;bottom:16px;right:16px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:7px 12px;font-size:11px;color:var(--muted);display:flex;align-items:center;gap:5px;z-index:200}
  .horario-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:4px}
  .dia-col{background:#ffffff;border:1px solid rgba(245,158,11,.25);border-radius:8px;overflow:hidden;box-shadow:0 2px 6px rgba(245,158,11,.06)}
  .dia-header{padding:5px 7px;font-size:9px;font-weight:700;text-transform:uppercase;background:rgba(245,158,11,.1);color:var(--accent);border-bottom:1px solid var(--border)}
  .dia-body{padding:5px}
  .dia-maq{font-size:9px;padding:3px 5px;background:var(--surface);border-radius:4px;margin-bottom:3px;border:1px solid var(--border)}
  .dia-empty{font-size:9px;color:var(--muted);padding:3px 5px;font-style:italic}
  .precio-estimado{font-size:11px;color:var(--muted);text-decoration:line-through}
  .precio-real{font-size:13px;font-weight:700;color:var(--green)}
  .precio-eco{font-size:13px;font-weight:700;color:var(--accent2)}
  .info-box{background:#fffbf0;border:1px solid rgba(245,158,11,.3);border-radius:9px;padding:9px 13px;font-size:12px;color:var(--accent);margin-bottom:11px}
  .edit-banner{background:#fffbf0;border:1px solid rgba(245,158,11,.4);border-radius:9px;padding:8px 12px;font-size:12px;color:var(--accent);margin-bottom:14px}
  .confirm-modal{background:rgba(239,68,68,.05);border:1px solid rgba(239,68,68,.3);border-radius:14px;padding:24px;text-align:center}
  .view-only-badge{background:rgba(59,130,246,.1);border:1px solid rgba(59,130,246,.25);border-radius:8px;padding:8px 13px;font-size:12px;color:var(--accent2);margin-bottom:12px;display:flex;align-items:center;gap:6px}
  .maq-check{display:flex;flex-direction:column;gap:6px;max-height:200px;overflow-y:auto;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:10px}
  .maq-check-item{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:7px;cursor:pointer;transition:background .12s}
  .maq-check-item:hover{background:rgba(245,158,11,.08)}
  .maq-check-item input[type=checkbox]{width:16px;height:16px;accent-color:var(--accent);cursor:pointer}
  .maq-check-item.checked{background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.3)}
  @media(min-width:768px){
    .hamburger{display:none!important}
    .topbar{padding:0 24px;height:60px}
    .topbar h1{font-size:18px}
    .topbar-date{display:block}
    .content{padding:22px 24px}
    .modal-overlay{align-items:center}
    .modal{border-radius:16px;padding:26px;width:90%}
    table{font-size:13px}
    th{padding:9px 18px}
    td{padding:11px 18px}
  }
  @media(max-width:767px){
    .sidebar{position:fixed;top:0;left:0;height:100%;transform:translateX(-100%);transition:transform .25s;z-index:50;width:240px}
    .sidebar.open{transform:translateX(0)}
    .sidebar-overlay.open{display:block}
    .hamburger{display:flex!important}
    .horario-grid{grid-template-columns:repeat(4,1fr)}
    .form-row{grid-template-columns:1fr}
    .role-card h4{font-size:12px}
    .role-card p{font-size:9px}
    .role-card{padding:14px 8px}
  }
`;

function ModalHeader({titulo,onClose,subtitulo=null,dirty=false}){
  const handleClose=()=>{
    if(dirty&&!window.confirm("Tienes cambios sin guardar. Salir de todas formas?"))return;
    onClose();
  };
  return(
    <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:16,gap:10}}>
      <div>
        <div style={{fontSize:17,fontWeight:700,fontFamily:"Syne,sans-serif"}}>{titulo}</div>
        {subtitulo&&<div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>{subtitulo}</div>}
      </div>
      <button onClick={handleClose} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",padding:"2px 8px",borderRadius:6,fontSize:22,lineHeight:1,flexShrink:0}}
        onMouseEnter={e=>e.currentTarget.style.color="var(--red)"}
        onMouseLeave={e=>e.currentTarget.style.color="var(--muted)"}>x</button>
    </div>
  );
}

// ─── COMPONENTES GLOBALES ─────────────────────────────────────────────────────
function MesNav({mes,setMes}){
  const prev=()=>{const[y,m]=mes.split('-').map(Number);const d=new Date(y,m-2);setMes(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);};
  const next=()=>{const[y,m]=mes.split('-').map(Number);const d=new Date(y,m);setMes(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);};
  return(
    <div className="mes-nav">
      <button onClick={prev} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",fontSize:18,padding:"0 4px"}}>‹</button>
      <span style={{flex:1,textAlign:"center",fontWeight:700,fontSize:14,color:"var(--text)"}}>{nombreMes(mes)}</span>
      <button onClick={next} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",fontSize:18,padding:"0 4px"}}>›</button>
    </div>
  );
}

function SearchBar({value,onChange,placeholder="Buscar...",total=null,filtrado=null}){
  return(
    <div style={{display:"flex",alignItems:"center",gap:8,background:"#ffffff",border:`1px solid ${value?"var(--accent)":"rgba(245,158,11,.25)"}`,borderRadius:9,padding:"8px 13px",marginBottom:14,transition:"border-color .15s"}}>
      <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={value?"var(--accent)":"var(--muted)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
      <input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
        style={{background:"none",border:"none",outline:"none",color:"var(--text)",fontSize:13,width:"100%",fontFamily:"'DM Sans',sans-serif"}}/>
      {value&&filtrado!==null&&total!==null&&(
        <span style={{fontSize:11,color:"var(--accent)",fontWeight:600,whiteSpace:"nowrap"}}>{filtrado}/{total}</span>
      )}
      {value&&<button onClick={()=>onChange("")} style={{background:"none",border:"none",color:"var(--muted)",cursor:"pointer",fontSize:16,padding:0,lineHeight:1,flexShrink:0}}>✕</button>}
    </div>
  );
}

function ConfirmDelete({texto,onConfirm,onCancel}){
  return(
    <div className="modal-overlay"><div className="modal" style={{maxWidth:380,textAlign:"center"}}>
      <div style={{fontSize:40,marginBottom:12}}>⚠️</div>
      <p style={{fontSize:14,color:"var(--text)",marginBottom:20}}>{texto}</p>
      <div style={{display:"flex",gap:10,justifyContent:"center"}}>
        <button className="btn btn-secondary" onClick={onCancel}>Cancelar</button>
        <button className="btn btn-danger" onClick={onConfirm}>Eliminar</button>
      </div>
    </div></div>
  );
}

const CloseBtn=({onClick})=>(
  <button onClick={onClick} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",padding:"2px 6px",borderRadius:6,fontSize:22,lineHeight:1,display:"flex",alignItems:"center",flexShrink:0}}
    onMouseEnter={e=>e.currentTarget.style.color="var(--text)"} onMouseLeave={e=>e.currentTarget.style.color="var(--muted)"}>✕</button>
);

// Mapeo de colecciones Firebase → tablas Supabase
const TABLE_MAP={
  productos:'productos',
  zonas:'zonas',
  creditos:'creditos',
  creditosCuotas:'creditos_cuotas',
  boletasDiarias:'boletas_diarias',
  pagosProgramados:'pagos_programados',
  proveedores:'proveedores',
  maquinas:'maquinas',
  stock:'stock',
  traslados:'traslados',
  ventas:'ventas',
  cobranzas:'cobranzas',
  gastos:'gastos',
  sugerencias:'sugerencias',
  devoluciones:'devoluciones',
  devolucionesClientes:'devoluciones_clientes',
  recargas:'recargas',
  recomendaciones:'recomendaciones',
  ingresosLote:'ingresos_lote',
  contratosPos:'contratos_pos',
  niubizReportes:'niubiz_reportes',
  pagosProveedor:'pagos_proveedor',
  depositosPos:'depositos_pos',
  presupuestos:'presupuestos',
  stockMaquina:'stock_maquina',
  sencillo:'sencillo',
  tickets:'tickets',
  productosEco:'productos_eco',
  personal:'personal',
  usuarios:'usuarios',
  listasPrecios:'listas_precios',
  cafeteras:'cafeteras',
  ventasCafeteras:'ventas_cafeteras',
  planogramas:'planogramas',
  ventasAtento:'ventas_atento',
  roles:'roles',
  fotosMaquina:'fotos_maquina',
  repuestos:'repuestos',
  lotes:'lotes',
  horario:'horario',
};

// Convertir snake_case de Supabase → camelCase para el frontend
const toCamel=(obj)=>{
  if(!obj||typeof obj!=='object')return obj;
  if(Array.isArray(obj))return obj.map(toCamel);
  const out={};
  for(const k in obj){
    const cam=k.replace(/_([a-z])/g,(_,l)=>l.toUpperCase());
    out[cam]=toCamel(obj[k]);
  }
  return out;
};

// Convertir camelCase → snake_case para guardar en Supabase
const toSnake=(obj)=>{
  if(!obj||typeof obj!=='object')return obj;
  if(Array.isArray(obj))return obj.map(toSnake);
  const out={};
  for(const k in obj){
    const sn=k.replace(/[A-Z]/g,l=>'_'+l.toLowerCase());
    const v=obj[k];
    // JSONB fields → keep as-is (already objects)
    out[sn]=v;
  }
  return out;
};

function useFirebase(){
  const [data,setData]=useState(null);
  const [errorCarga,setErrorCarga]=useState("");
  const cargadoRef=useRef(false);const intentosCarga=useRef(0);
  const [syncCount,setSyncCount]=useState(0);
  const syncing=syncCount>0;
  const incSync=()=>setSyncCount(n=>n+1);
  const decSync=()=>setSyncCount(n=>Math.max(0,n-1));

  const mountedRef=useRef(true);
  const pollingPaused=useRef(false);
  useEffect(()=>{return()=>{mountedRef.current=false;};},[]);

  const pausePolling=()=>{pollingPaused.current=true;};
  const resumePolling=()=>{pollingPaused.current=false;};

  const loadAll=useCallback(async(force=false)=>{
    if(!force&&pollingPaused.current)return;
    // Skip poll if user is actively typing in an input (only during auto-poll, not forced)
    if(!force&&document.activeElement&&['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))return;
    try{
      const tables=['productos','proveedores','maquinas','stock','traslados','ventas',
        'cobranzas','gastos','sugerencias','devoluciones','stock_maquina','sencillo',
        'tickets','productos_eco','personal','usuarios','listas_precios','cafeteras',
        'ventas_cafeteras','planogramas','ventas_atento','roles','fotos_maquina','repuestos','lotes','devoluciones_clientes','recargas','recomendaciones','ingresos_lote','contratos_pos','niubiz_reportes','pagos_proveedor','depositos_pos','presupuestos','zonas','creditos','creditos_cuotas','boletas_diarias','pagos_programados'];
      // Supabase devuelve máx. 1000 filas por consulta: se pide por páginas para no perder ventas
      const traerTodo=async(t)=>{
        const cols=t==='ventas_atento'?COLS_ATENTO:'*';
        let todo=[];
        for(let desde=0;;desde+=1000){
          // Cada página se reintenta (hasta 3 veces, con tope de 25 s): un fallo suelto de red ya no deja la app cargando para siempre
          let rows=null,error=null;
          for(let intento=0;intento<3;intento++){
            try{
              const r=await Promise.race([supabase.from(t).select(cols).order('id',{ascending:true}).range(desde,desde+999),new Promise((_,rej)=>setTimeout(()=>rej(new Error('tiempo agotado')),25000))]);
              rows=r.data;error=r.error||null;
            }catch(e){rows=null;error=e;}
            if(!error)break;
            await new Promise(r=>setTimeout(r,700*(intento+1)));
          }
          if(error)throw new Error('No se pudo leer «'+t+'»: '+(error.message||error));
          todo=todo.concat(rows||[]);
          if(!rows||rows.length<1000)break;
        }
        return {data:todo};
      };
      const results=await Promise.all(tables.map(traerTodo));
      // Horario es especial — clave primaria es "dia"
      const {data:horarioData}=await supabase.from('horario').select('*');
      const horarioObj={};
      (horarioData||[]).forEach(r=>{
        horarioObj[r.dia]={
          maquinas:[],
          asignaciones:r.asignaciones||{},
          mensajeGeneral:r.mensaje_general||'',
          comentarios:{},
        };
      });

      const [productos,proveedores,maquinas,stock,traslados,ventas,
        cobranzas,gastos,sugerencias,devoluciones,stockMaquina,sencillo,
        tickets,productosEco,personal,usuarios,listasPrecios,cafeteras,
        ventasCafeteras,planogramas,ventasAtento,roles,fotosMaquina,repuestos,lotes,devolucionesClientes,recargas,recomendaciones,ingresosLote,contratosPos,niubizReportes,pagosProveedor,depositosPos,presupuestos,zonas,creditos,creditosCuotas,boletasDiarias,pagosProgramados]=results.map(r=>toCamel(r.data||[]));

      if(!mountedRef.current)return;
      const newData={
        productos,proveedores,maquinas,stock,traslados,ventas,
        cobranzas,gastos,sugerencias,devoluciones,
        stockMaquina,sencillo,tickets,productosEco,personal,
        usuarios,listasPrecios,cafeteras,ventasCafeteras,planogramas,ventasAtento,roles,fotosMaquina,repuestos,lotes,devolucionesClientes,recargas,recomendaciones,ingresosLote,contratosPos,niubizReportes,pagosProveedor,depositosPos,presupuestos,zonas,creditos,creditosCuotas,boletasDiarias,pagosProgramados,
        horario:horarioObj,
      };
      cargadoRef.current=true;intentosCarga.current=0;setErrorCarga("");
      // Solo actualiza si los datos cambiaron — evita re-renders innecesarios que cierran modales
      setData(prev=>{
        if(prev&&JSON.stringify(prev)===JSON.stringify(newData))return prev;
        return newData;
      });
    }catch(err){
      console.error('Error cargando datos:',err);
      // Si ya había datos en pantalla se conservan; si es la primera carga se reintenta sola
      if(!cargadoRef.current&&mountedRef.current){
        intentosCarga.current+=1;setErrorCarga((err&&err.message)||'No se pudo conectar');
        if(intentosCarga.current<=6)setTimeout(()=>{if(mountedRef.current&&!cargadoRef.current)loadAll(true);},3000);
      }
    }
  },[]);

  useEffect(()=>{
    loadAll();
    // Polling cada 15 segundos para mantener datos frescos (multi-usuario)
    // No polling automático — datos se actualizan al guardar
    return()=>{};
  },[loadAll]);

  const save=async(collection,id,val)=>{
    incSync();
    try{
      const table=TABLE_MAP[collection];
      if(!table){console.error('Tabla no encontrada:',collection);return;}

      if(collection==='horario'){
        // Horario usa "dia" como PK
        const dia=id;
        const row={
          dia,
          asignaciones:val.asignaciones||{},
          mensaje_general:val.mensajeGeneral||val.mensaje_general||'',
        };
        const {error:erH}=await supabase.from('horario').upsert(row,{onConflict:'dia'});
        if(erH){console.error('Error guardando horario:',erH);notificar('No se pudo guardar: '+erH.message,'error');}
      }else{
        const row=toSnake({...val,id});
        // Las columnas de fecha no aceptan texto vacío: se guardan como nulas
        Object.keys(row).forEach(k=>{if(row[k]===''&&(k==='fecha'||k.startsWith('fecha_')||k.endsWith('_fecha')))row[k]=null;});
        const {error:erS}=await supabase.from(table).upsert(row,{onConflict:'id'});
        if(erS){console.error('Error guardando en '+table+':',erS);notificar('No se pudo guardar ('+table+'): '+(erS.message||'error'),'error');}
      }
      await loadAll(true);
    }catch(err){
      console.error('Error guardando:',err);
    }finally{
      decSync();
    }
  };

  const saveMulti=async(ops)=>{
    incSync();
    try{
      for(const[col,id,val]of ops){
        const table=TABLE_MAP[col];
        if(!table)continue;
        const row=toSnake({...val,id});
        await supabase.from(table).upsert(row,{onConflict:'id'});
      }
      await loadAll(true);
    }catch(err){
      console.error('Error en saveMulti:',err);
    }finally{
      decSync();
    }
  };

  const del=async(collection,id)=>{
    incSync();
    try{
      const table=TABLE_MAP[collection];
      if(!table)return;
      await supabase.from(table).delete().eq('id',id);
      await loadAll(true);
    }catch(err){
      console.error('Error eliminando:',err);
    }finally{
      decSync();
    }
  };

  return{data,save,saveMulti,del,syncing,pausePolling,resumePolling,loadAll,errorCarga};
}


function LoginScreen({onLogin,usuarios=[]}){
  const [dni,setDni]=useState("");
  const [pass,setPass]=useState("");
  const [error,setError]=useState("");
  const intentar=()=>{
    if(!dni.trim()||!pass.trim()){setError("Ingresa tu DNI y contraseña");return;}
    // Clave maestra de emergencia para primer acceso
    if(dni.trim()==="admin"&&pass==="gamatic2024"){
      setError("");onLogin({tipo:"usuario",role:"admin",usuario:{id:"u_admin",nombre:"Administrador",dni:"admin",rol:"admin",activo:true}});
      return;
    }
    const u=usuarios.find(u=>u.dni===dni.trim()&&u.password===pass&&u.activo!==false);
    if(!u){setError("DNI o contraseña incorrectos");return;}
    setError("");onLogin({tipo:"usuario",role:u.rol,usuario:u});
  };
  return(
    <div className="login-screen">
      <div className="login-card">
        <div className="login-logo">
          <div style={{display:"flex",justifyContent:"center",marginBottom:16}}><Logo/></div>
          <p style={{textAlign:"center",color:"#64748b",fontSize:13}}>Sistema de gestión de máquinas expendedoras</p>
        </div>
        <div style={{marginBottom:20,textAlign:"center"}}>
          <div style={{fontSize:13,fontWeight:600,color:"#94a3b8",marginBottom:4}}>Ingresa con tu cuenta GAMATIC</div>
        </div>
        <div className="form-group">
          <label>DNI</label>
          <input value={dni} onChange={e=>{setDni(e.target.value);setError("");}}
            onKeyDown={e=>e.key==="Enter"&&document.getElementById("pass-input")?.focus()}
            placeholder="Ingresa tu DNI" maxLength={8} autoFocus
            style={{letterSpacing:2,fontSize:16}}/>
        </div>
        <div className="form-group" style={{marginBottom:20}}>
          <label>Contraseña</label>
          <input id="pass-input" type="password" value={pass} onChange={e=>{setPass(e.target.value);setError("");}}
            onKeyDown={e=>e.key==="Enter"&&intentar()} placeholder="Tu contraseña"/>
          {error&&<div style={{color:"var(--red)",fontSize:12,marginTop:6,display:"flex",alignItems:"center",gap:5}}>⚠️ {error}</div>}
        </div>
        <button className="btn btn-primary" style={{width:"100%",justifyContent:"center",padding:14,fontSize:15,borderRadius:10}} onClick={intentar}>
          <Icon name="lock" size={15}/>Ingresar
        </button>
        <div style={{textAlign:"center",fontSize:11,color:"#475569",marginTop:14}}>
          ¿Sin acceso? Contacta al administrador del sistema.
        </div>
      </div>
    </div>
  );
}

// ─── DASHBOARD con filtro por máquina ──────────────────────────────────────────
// ─── POS: comisión sobre ventas con tarjeta / QR ───────────────────────────────
const COMISION_POS_DEFECTO=3.45;
// Tarifas del contrato con Niubiz (solicitud de afiliación 651069989, sin IGV): 3.45% + S/ 0.15 por operación; alquiler del POS S/ 63.50 al mes; IGV 18%
const TARIFA_POS_DEF={tasa:3.45,tasaForaneaVisa:3.99,tasaForaneaMc:4.13,fijo:0.15,igv:18,mensual:63.5,nombre:"Contrato Niubiz",id:null};
let CONTRATOS_POS=[];
const setContratosPos=(arr)=>{CONTRATOS_POS=Array.isArray(arr)?arr:[];};
// Tarifa que aplica a una máquina: el contrato que tenga asignado, o el principal (o el primero vigente); si no hay ninguno, los valores del contrato Niubiz 651069989
function tarifaPOS(m){
  const act=CONTRATOS_POS.filter(c=>c.activo!==false);
  const c=(m&&m.contratoPosId&&CONTRATOS_POS.find(x=>x.id===m.contratoPosId))||act.find(x=>x.principal)||act[0]||CONTRATOS_POS[0];
  if(!c)return TARIFA_POS_DEF;
  const n=(v,d)=>v==null||v===""?d:+v;
  return{tasa:n(c.tasaNacional,3.45),tasaForaneaVisa:n(c.tasaForaneaVisa,3.99),tasaForaneaMc:n(c.tasaForaneaMc,4.13),fijo:n(c.fijoOperacion,0.15),igv:n(c.igv,18),mensual:n(c.alquilerMensual,63.5),nombre:c.nombre,id:c.id};
}
const leerTarifaPOS=()=>tarifaPOS(null);
const comisionOp=(valor,t)=>((+valor||0)*t.tasa/100+t.fijo)*(1+t.igv/100);
const inversionTotal=(m)=>(+m?.costoInversion||0)+(+m?.pagoPos||0)+(+m?.pagoTelemetria||0);
const simMensualDe=(m)=>(m&&m.simMensual!=null&&m.simMensual!=="")?(+m.simMensual||0):20;
const mensualidadPOS=(m)=>{if(!m||!m.conPos)return 0;const t=tarifaPOS(m);return t.mensual*(1+t.igv/100)+simMensualDe(m);};
const esPagoElectronico=(pago)=>!!pago&&!/efectivo/i.test(String(pago));
// Trae las ventas ACEPTADAS de Atento en el rango (sin duplicados) con su medio de pago
async function cargarPagosAtento(ini,fin){
  const {data:rows,error}=await supabase.from("ventas_atento")
    .select("id,maquina_id,transacciones").lte("desde",fin+" 23:59:59").gte("hasta",ini+" 00:00:00");
  if(error)throw error;
  const out=[];const visto=new Set();
  (rows||[]).forEach(r=>{
    (Array.isArray(r.transacciones)?r.transacciones:[]).forEach(t=>{
      let fecha=String(t.fecha||"");
      if(!/^[0-9]{4}-/.test(fecha)){const q=fecha.split(/[-/]/);if(q.length===3)fecha=q[2]+"-"+q[1].padStart(2,"0")+"-"+q[0].padStart(2,"0");}
      if(fecha<ini||fecha>fin)return;
      if(String(t.status||"").toUpperCase()!=="ACEPTADA")return;
      const num=t.num!=null?t.num:parseInt(t.numAtento,10);
      if(!isNaN(num)){const k=r.maquina_id+"|"+num;if(visto.has(k))return;visto.add(k);}
      out.push({maquinaId:r.maquina_id,fecha,hora:String(t.hora||""),pago:t.pago||"",tecnologia:String(t.tecnologia||""),valor:+t.valor||0});
    });
  });
  return out;
}
// Por máquina: separa lo cobrado en efectivo (monedas/billetes, sin comisión) de lo cobrado con tarjeta/QR (aquí sí aplica la comisión del POS)
function comisionPorMaquina(trans,maquinas){
  const res={};
  const maqPorId={};
  (maquinas||[]).forEach(m=>{maqPorId[m.id]=m;res[m.id]={bruto:0,comision:0,tasa:m.conPos?tarifaPOS(m).tasa:0,efectivo:0,qr:0,tarjeta:0,ops:0,mensual:mensualidadPOS(m)};});
  (trans||[]).forEach(t=>{
    const r=res[t.maquinaId];if(!r)return;
    if(!esPagoElectronico(t.pago)){r.efectivo+=t.valor;return;}
    if(/yape|qr/i.test(String(t.pago)))r.qr+=t.valor;else r.tarjeta+=t.valor;
    r.bruto+=t.valor;r.ops++;if(r.tasa>0)r.comision+=comisionOp(t.valor,tarifaPOS(maqPorId[t.maquinaId]));
  });
  return res;
}
function useComisionesPOS(data,ini,fin){
  const [trans,setTrans]=useState([]);
  const hayPOS=(data.maquinas||[]).length>0;
  useEffect(()=>{let vivo=true;if(!hayPOS){setTrans([]);return;}
    cargarPagosAtento(ini,fin).then(r=>{if(vivo)setTrans(r);}).catch(()=>{if(vivo)setTrans([]);});
    return()=>{vivo=false;};},[ini,fin,hayPOS,(data.ventasAtento||[]).length]);
  const llaveContratos=JSON.stringify(data.contratosPos||[]);
  return useMemo(()=>comisionPorMaquina(trans,data.maquinas),[trans,data.maquinas,llaveContratos]);
}
const rangoDeMes=(m)=>{const [y,mm]=m.split("-").map(Number);return [m+"-01",m+"-"+String(new Date(y,mm,0).getDate()).padStart(2,"0")];};

// ─── Costo real vs estimado ────────────────────────────────────────────────────
// Real: ventas con producto identificado (planograma). Estimado: ventas de Atento sin planograma.
function ratioGlobalCosto(data){
  let ing=0,cos=0;
  (data.ventas||[]).forEach(v=>{const p=(data.productos||[]).find(x=>x.id===v.productoId);if(p&&p.costo>0){ing+=(v.ingreso||0);cos+=p.costo*(v.cantidad||0);}});
  if(ing>=100&&cos>0)return{ratio:cos/ing,metodo:"ventas con planograma"};
  const l=(data.productos||[]).filter(p=>p.costo>0&&p.precioVenta>0);
  if(l.length)return{ratio:l.reduce((t,p)=>t+p.costo/p.precioVenta,0)/l.length,metodo:"promedio costo/precio del catálogo"};
  return{ratio:0.6,metodo:"valor por defecto (60%)"};
}
function costoDeVentas(data,vs,m){
  let ingC=0,costoR=0,ingS=0;
  (vs||[]).forEach(v=>{
    const p=(data.productos||[]).find(x=>x.id===v.productoId);
    if(p){ingC+=(v.ingreso||0);costoR+=(p.costo||0)*(v.cantidad||0);}else ingS+=(v.ingreso||0);
  });
  // Sin planograma: costo = venta / (1 + % de ganancia de la máquina). Ej.: 40% de ganancia sobre el costo → costo = 71.4% de la venta
  const mg=m&&m.margenGanancia!=null&&m.margenGanancia!==""?+m.margenGanancia:40;
  const ratio=1/(1+mg/100);
  const metodo="ganancia de "+mg+"% de la máquina";
  const costoE=ingS*ratio;
  const tot=ingC+ingS;
  return{ingC,costoR,ingS,costoE,costo:costoR+costoE,ratio,metodo,pctEst:tot>0?ingS/tot:0};
}

// ─── Costos de ventas Atento: asigna a cada venta el producto del planograma vigente ───
const _normEspC=(x)=>{const t=String(x||'').trim();return /^\d+$/.test(t)?String(parseInt(t,10)):t;};
function ventasAtentoSinCosto(data,maqIds=null){
  return (data.ventas||[]).filter(v=>v.origen==='atento'&&!v.productoId&&(!maqIds||maqIds.includes(v.maquinaId)));
}
// Devuelve [{id,productoId,productoNombre}] de las ventas que se pueden resolver con los planogramas actuales
function resolverCostosAtento(data){
  const porMaq={};
  (data.planogramas||[]).forEach(p=>{(porMaq[p.maquinaId]=porMaq[p.maquinaId]||[]).push(p);});
  Object.values(porMaq).forEach(l=>l.sort((a,b)=>((a.fecha||'')+(a.hora||'')).localeCompare((b.fecha||'')+(b.hora||''))));
  const out=[];
  ventasAtentoSinCosto(data).forEach(v=>{
    const l=porMaq[v.maquinaId]||[];let plan=null;
    for(const p of l){if((p.fecha||'')<=(v.fecha||''))plan=p;else break;}
    if(!plan)return;
    const it=(plan.espirales||[]).find(e=>_normEspC(e.espiral)===_normEspC(v.espiral));
    if(!it||!it.productoId)return;
    if(!(data.productos||[]).some(pr=>pr.id===it.productoId))return;
    out.push({id:v.id,productoId:it.productoId,productoNombre:it.producto||v.productoNombre});
  });
  return out;
}
function AvisoCostosAtento({data,maqIds,recargar}){
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState("");
  const sin=ventasAtentoSinCosto(data,maqIds);
  if(!sin.length&&!msg)return null;
  const monto=sin.reduce((t,v)=>t+(v.ingreso||0),0);
  const resolubles=resolverCostosAtento(data).filter(r=>sin.some(v=>v.id===r.id));
  const recalcular=async()=>{
    setBusy(true);setMsg("");
    try{
      let n=0;
      for(const r of resolubles){
        const {error}=await supabase.from("ventas").update({producto_id:r.productoId,producto_nombre:r.productoNombre}).eq("id",r.id);
        if(error)throw error;n++;
      }
      if(recargar)await recargar();
      setMsg("✅ Se asignó el producto a "+n+" ventas.");
    }catch(e){setMsg("No se pudo recalcular: "+(e.message||""));}
    setBusy(false);
  };
  return(
    <div style={{background:"rgba(245,158,11,.1)",border:"1px solid rgba(245,158,11,.35)",borderRadius:10,padding:"10px 14px",marginBottom:12,fontSize:12,color:"var(--amber)"}}>
      {sin.length>0&&<div>⚠️ <strong>{sin.length}</strong> ventas de Atento (S/ {monto.toFixed(2)}) no tienen producto identificado: su costo se calcula como estimado. Se vuelve costo real al identificarlas con la foto/planograma de la máquina vigente en esa fecha.</div>}
      {sin.length>0&&resolubles.length>0&&recargar&&<button className="btn btn-secondary btn-sm" style={{marginTop:6}} disabled={busy} onClick={recalcular}>{busy?"⏳ Recalculando...":"Recalcular costos ("+resolubles.length+" ventas se pueden resolver)"}</button>}
      {sin.length>0&&resolubles.length===0&&<div style={{marginTop:4,color:"var(--muted)"}}>Aún no hay planograma que cubra esas fechas.</div>}
      {msg&&<div style={{marginTop:4}}>{msg}</div>}
    </div>
  );
}

function Dashboard({data,recargar=null}){
  const [mes,setMes]=useState(mesActual());
  const [maqFiltro,setMaqFiltro]=useState("todas");
  const maqActivas=data.maquinas.filter(m=>m.activa);
  const maqList=maqFiltro==="todas"?maqActivas:maqActivas.filter(m=>m.id===maqFiltro);
  const maqIds=maqList.map(m=>m.id);
  const ventasMes=data.ventas.filter(v=>v.fecha?.startsWith(mes)&&maqIds.includes(v.maquinaId));
  const cobranzasMes=data.cobranzas.filter(c=>c.fecha?.startsWith(mes)&&maqIds.includes(c.maquinaId));
  const gastosMes=data.gastos.filter(g=>gastoOperativo(g)&&g.fecha?.startsWith(mes)&&(maqFiltro==="todas"||!g.maquinaId||g.maquinaId===maqFiltro));
  const tv=ventasMes.reduce((s,v)=>s+(v.ingreso||0),0);
  const tc=cobranzasMes.reduce((s,c)=>s+(c.monto||0),0);
  const ta=maqList.reduce((s,m)=>s+(m.alquiler||0),0);
  const tg=gastosMes.reduce((s,g)=>s+(g.monto||0),0);
  const devMes=(data.devolucionesClientes||[]).filter(d=>d.fecha?.startsWith(mes)&&(maqFiltro==="todas"||d.maquinaId===maqFiltro));
  const td=devMes.reduce((s,d)=>s+(d.monto||0),0);
  const rg=ratioGlobalCosto(data);
  const cp=maqList.reduce((s,m)=>s+costoDeVentas(data,ventasMes.filter(v=>v.maquinaId===m.id),m).costo,0);
  const ingSinPlano=maqList.reduce((s,m)=>s+costoDeVentas(data,ventasMes.filter(v=>v.maquinaId===m.id),m).ingS,0);
  const cpReal=maqList.reduce((s,m)=>s+costoDeVentas(data,ventasMes.filter(v=>v.maquinaId===m.id),m).costoR,0);
  const cpEst=cp-cpReal;
  const [movRep,setMovRep]=useState([]);
  useEffect(()=>{(async()=>{const [y,m]=mes.split("-").map(Number);const fin=mes+"-"+String(new Date(y,m,0).getDate()).padStart(2,"0");
    const {data:r}=await supabase.from("repuestos_movimientos").select("*").eq("tipo","salida").gte("fecha",mes+"-01").lte("fecha",fin);setMovRep(toCamel(r||[]));})().catch(()=>setMovRep([]));},[mes,data.repuestos]);
  const movRepSel=movRep.filter(r=>maqFiltro==="todas"||!r.maquinaId||r.maquinaId===maqFiltro);
  const tr=movRepSel.reduce((s,r)=>s+(r.cantidad||0)*(r.costoUnitario||0),0);
  const [iniM,finM]=rangoDeMes(mes);
  const comPOS=useComisionesPOS(data,iniM,finM);
  const tcom=maqList.reduce((s,m)=>s+(comPOS[m.id]?.comision||0),0);
  const tmens=maqList.reduce((s,m)=>s+(comPOS[m.id]?.mensual||0),0);
  const nTerm=maqList.filter(m=>m.conPos).length;
  const tarPrinc=leerTarifaPOS();
  // Costo por producto del mes: real si el producto tiene costo; estimado (venta ÷ (1 + % ganancia de la máquina)) si la venta no tiene producto
  const costoProd=useMemo(()=>{
    const [ini,fin]=rangoDeMes(mes);
    const filas={};
    maqList.forEach(m=>{
      const mg=m.margenGanancia!=null&&m.margenGanancia!==""?+m.margenGanancia:40;
      const ratio=1/(1+mg/100);
      ventasPorProductoMaq(data,m.id,ini,fin).lista.forEach(r=>{
        const p=r.productoId?(data.productos||[]).find(x=>x.id===r.productoId):null;
        const real=!!(p&&p.costo>0);
        const key=r.productoId?"p"+r.productoId:(r.identificado?"n"+String(r.nombre).toLowerCase():"sin");
        if(!filas[key])filas[key]={key,nombre:key==="sin"?"Sin producto identificado":r.nombre,sinId:key==="sin",qty:0,ingreso:0,costo:0,est:false};
        const f=filas[key];
        f.qty+=r.qty;f.ingreso+=r.ingreso;
        if(real)f.costo+=p.costo*r.qty;else{f.costo+=r.ingreso*ratio;f.est=true;}
      });
    });
    const lista=Object.values(filas).sort((a,b)=>b.costo-a.costo);
    return{lista,total:lista.reduce((t,f)=>t+f.costo,0),hayEst:lista.some(f=>f.est)};
  },[data,mes,maqFiltro]);
  const util=tv-cp-ta-tg-tr-tcom-tmens-td;
  // Ganancia por medio de pago: efectivo (sin comisión) vs POS (tarjeta/QR, menos comisión). Costo repartido según el peso de cada medio en las ventas de la máquina.
  const filasPago=maqList.map(m=>{
    const vm=ventasMes.filter(v=>v.maquinaId===m.id);
    const ing=vm.reduce((t,v)=>t+(v.ingreso||0),0);
    const cost=costoDeVentas(data,vm,m).costo;
    const mg=m.margenGanancia!=null&&m.margenGanancia!==""?+m.margenGanancia:40;
    const k=ing>0?cost/ing:1/(1+mg/100);
    const r=comPOS[m.id]||{efectivo:0,bruto:0,comision:0,tasa:0};
    return{m,ef:r.efectivo,pos:r.bruto,com:r.comision,tasa:r.tasa,gEf:r.efectivo*(1-k),gPos:r.bruto*(1-k)-r.comision};
  });
  const tPago=filasPago.reduce((a,f)=>({ef:a.ef+f.ef,pos:a.pos+f.pos,com:a.com+f.com,gEf:a.gEf+f.gEf,gPos:a.gPos+f.gPos}),{ef:0,pos:0,com:0,gEf:0,gPos:0});
  const stockBajo=data.stock.filter(s=>s.cantidad<=s.minimo);
  const dias=[...new Set(ventasMes.map(v=>v.fecha))].sort();
  const acum=dias.map(d=>({fecha:d,total:ventasMes.filter(v=>v.fecha<=d).reduce((s,v)=>s+(v.ingreso||0),0)}));
  return(
    <div>
      {stockBajo.length>0&&<div className="alert-box"><Icon name="alert" size={14}/>{stockBajo.length} producto(s) con stock bajo mínimo</div>}
      <AlertasVencimiento data={data}/>
      <MesNav mes={mes} setMes={setMes}/>
      <AvisoCostosAtento data={data} maqIds={maqIds} recargar={recargar}/>
      {/* Filtro por máquina */}
      <div className="filtro-bar">
        <span className="filtro-label"><Icon name="filter" size={13}/> Máquina:</span>
        <select value={maqFiltro} onChange={e=>setMaqFiltro(e.target.value)}>
          <option value="todas">Todas las activas</option>
          {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
        </select>
      </div>
      <div className="cards">
        {[["Ventas",fmt(tv),"green",`${ventasMes.length} registros`],["Costo de productos",fmt(cp),"red",cpEst>0?`real ${fmt(cpReal)} + estimado ${fmt(cpEst)}`:"costo real"],["Cobranza",fmt(tc),"amber",`${cobranzasMes.length} visitas`],["Alquiler",fmt(ta),"blue",`${maqList.length} máq.`],["Gastos extras",fmt(tg+tr),"red",`${gastosMes.length} reg.${tr>0?" + repuestos "+fmt(tr):""}`],["Comisión POS",fmt(tcom),"red",tarPrinc.tasa+"% + S/ "+tarPrinc.fijo.toFixed(2)+" por operación, con IGV"],["Alquiler de POS y SIM",fmt(tmens),"red",nTerm+" terminal(es) · S/ "+tarPrinc.mensual.toFixed(2)+" + IGV + SIM S/ 20 c/u"],["Devoluciones a clientes",fmt(td),"red",`${devMes.length} devolución(es)`],["Utilidad",fmt(util),util>=0?"green":"red","neto del mes"]].map(([l,v,c,s])=>(
          l==="Utilidad"
            ?<div key={l} className="card" style={{gridColumn:"1 / -1",background:"rgba(16,185,129,.06)",display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:8}}><div><div className="card-label" style={{marginBottom:0}}>{l}</div><div className="card-sub">{s}</div></div><div className={`card-value ${c}`} style={{fontSize:26}}>{v}</div></div>
            :<div key={l} className="card"><div className="card-label">{l}</div><div className={`card-value ${c}`}>{v}</div><div className="card-sub">{s}</div></div>
        ))}
      </div>
      {ingSinPlano>0&&<div style={{fontSize:11,color:"var(--muted)",marginBottom:10}}>ℹ️ El costo incluye una <strong>estimación</strong> para S/ {ingSinPlano.toFixed(2)} de ventas de Atento sin planograma (se calcula con el % de ganancia de cada máquina). Con la foto de la máquina pasa a costo real.</div>}
      {costoProd.lista.length>0&&(
        <div className="section" style={{marginBottom:14}}>
          <div className="section-header"><h3>📦 Costo por producto — {nombreMes(mes)}</h3></div>
          <div className="table-wrap"><table>
            <thead><tr><th>Producto</th><th>Unidades</th><th>Ventas</th><th>Costo</th><th>Tipo</th></tr></thead>
            <tbody>
              {costoProd.lista.map(f=>(
                <tr key={f.key}>
                  <td><strong style={f.sinId?{color:"var(--muted)"}:undefined}>{f.nombre}</strong></td>
                  <td>{f.qty}</td><td>{fmt(f.ingreso)}</td>
                  <td style={{fontWeight:600}}>{fmt(f.costo)}</td>
                  <td>{f.est?<span className="badge amber">Estimado</span>:<span className="badge green">Real</span>}</td>
                </tr>
              ))}
              <tr><td><strong>Total</strong></td><td><strong>{costoProd.lista.reduce((t,f)=>t+f.qty,0)}</strong></td><td><strong>{fmt(costoProd.lista.reduce((t,f)=>t+f.ingreso,0))}</strong></td><td><strong>{fmt(costoProd.total)}</strong></td><td></td></tr>
            </tbody>
          </table></div>
          {costoProd.hayEst&&<div style={{padding:"8px 14px 12px",fontSize:11,color:"var(--muted)"}}>ℹ️ Los costos «Estimado» no son reales: se calculan con el % de ganancia de la máquina porque falta el planograma (foto) que identifica el producto.</div>}
        </div>
      )}
      {(tPago.ef+tPago.pos)>0&&(
        <div className="section" style={{marginBottom:14}}>
          <div className="section-header"><h3>💵 vs 💳 Ganancia por medio de pago — {nombreMes(mes)}</h3></div>
          <div style={{padding:"4px 14px 10px",fontSize:11,color:"var(--muted)"}}>Efectivo (monedas y billetes) no paga comisión. Tarjeta y QR sí pagan la comisión del POS. La ganancia es ventas − costo del producto − comisión; el alquiler y los gastos se descuentan aparte en la utilidad.</div>
          <div className="cards" style={{padding:"0 14px 12px"}}>
            <div className="card"><div className="card-label">💵 Ganancia con efectivo</div><div className="card-value green">{fmt(tPago.gEf)}</div><div className="card-sub">ventas {fmt(tPago.ef)} · sin comisión</div></div>
            <div className="card"><div className="card-label">💳 Ganancia con POS (tarjeta + QR)</div><div className="card-value blue">{fmt(tPago.gPos)}</div><div className="card-sub">ventas {fmt(tPago.pos)} · comisión −{fmt(tPago.com)}</div></div>
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th>Máquina</th><th>💵 Efectivo</th><th>Ganancia efectivo</th><th>💳 Tarjeta/QR</th><th>Comisión</th><th>Ganancia POS</th></tr></thead>
            <tbody>{filasPago.map(f=>(
              <tr key={f.m.id}><td><strong>{f.m.nombre}</strong></td><td>{fmt(f.ef)}</td><td style={{color:"var(--green)",fontWeight:600}}>{fmt(f.gEf)}</td><td>{fmt(f.pos)}</td><td style={{color:"var(--red)"}}>{f.com>0?"−"+fmt(f.com)+" ("+(f.pos>0?(f.com/f.pos*100).toFixed(1):0)+"%)":"—"}</td><td style={{color:"var(--accent2)",fontWeight:600}}>{fmt(f.gPos)}</td></tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
      {acum.length>0&&(
        <div className="section" style={{marginBottom:14}}>
          <div className="section-header"><h3>Avance de ventas — {nombreMes(mes)}{maqFiltro!=="todas"&&` · ${maqActivas.find(m=>m.id===maqFiltro)?.nombre}`}</h3></div>
          <div style={{padding:13}}>
            {acum.map((a,i)=>{const pct=tv>0?(a.total/tv*100):0;return(<div key={i} style={{marginBottom:7}}><div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:2}}><span style={{color:"var(--muted)"}}>{a.fecha}</span><span style={{color:"var(--green)",fontWeight:600}}>{fmt(a.total)}</span></div><div style={{height:5,background:"var(--surface2)",borderRadius:4,overflow:"hidden"}}><div style={{height:"100%",width:`${pct}%`,background:"var(--green)",borderRadius:4}}/></div></div>);})}
          </div>
        </div>
      )}
      <div className="section">
        <div className="section-header"><h3>Rendimiento por máquina — {nombreMes(mes)}</h3></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Máquina</th><th>Ubicación</th><th>Ventas</th><th>Alquiler</th><th>Gastos</th><th>Rentabilidad</th></tr></thead>
          <tbody>{maqList.map(m=>{
            const vm=ventasMes.filter(v=>v.maquinaId===m.id);
            const ing=vm.reduce((s,v)=>s+(v.ingreso||0),0);
            const ce=costoDeVentas(data,vm,m);const cost=ce.costo;
            const gm=gastosMes.filter(g=>g.maquinaId===m.id).reduce((s,g)=>s+(g.monto||0),0);
            const gr=movRep.filter(r=>r.maquinaId===m.id).reduce((s,r)=>s+(r.cantidad||0)*(r.costoUnitario||0),0);
            const rent=ing-cost-(m.alquiler||0)-gm-gr-(comPOS[m.id]?.comision||0)-(comPOS[m.id]?.mensual||0);
            return(<tr key={m.id}><td><strong>{m.nombre}</strong></td><td style={{color:"var(--muted)",fontSize:11}}>{m.ubicacion}</td><td>{fmt(ing)}</td><td style={{color:"var(--red)"}}>{fmt(m.alquiler)}</td><td style={{color:"var(--red)"}}>{gm+gr+(comPOS[m.id]?.comision||0)>0?fmt(gm+gr+(comPOS[m.id]?.comision||0)):"—"}</td><td><span className={`badge ${rent>=0?"green":"red"}`}>{fmt(rent)}</span></td></tr>);
          })}</tbody>
        </table></div>
      </div>
    </div>
  );
}

// ─── HISTORIAL DE PLANOGRAMAS: cada foto abre un ciclo; se relaciona con sus ventas ───
function HistorialPlanogramas({data}){
  const [maqF,setMaqF]=useState("todas");
  const [det,setDet]=useState(null);
  const [zoom,setZoom]=useState(null);
  const ini=(p)=>(p.fecha||"")+" "+(p.hora||"00:00:00");
  const maqs=(data.maquinas||[]).filter(m=>m.activa);
  const ciclos=[];
  maqs.filter(m=>maqF==="todas"||m.id===maqF).forEach(m=>{
    const plans=(data.planogramas||[]).filter(p=>p.maquinaId===m.id).sort((a,b)=>ini(a).localeCompare(ini(b)));
    plans.forEach((p,k)=>{
      const sig=plans[k+1]||null;
      const vs=(data.ventas||[]).filter(v=>v.maquinaId===m.id&&v.origen==="atento"&&(v.fecha||"")>=p.fecha&&(!sig||(v.fecha||"")<sig.fecha||((v.fecha||"")===sig.fecha&&sig.fecha===p.fecha)));
      const ing=vs.reduce((t,v)=>t+(v.ingreso||0),0);
      const cant=vs.reduce((t,v)=>t+(v.cantidad||0),0);
      const costo=vs.reduce((t,v)=>{const pr=(data.productos||[]).find(x=>x.id===v.productoId);return t+(pr?(pr.costo||0)*(v.cantidad||0):0);},0);
      const foto=(data.fotosMaquina||[]).find(f=>f.planogramaId===p.id);
      const esp=p.espirales||[];
      const conProd=esp.filter(e=>e.producto&&!/^(vac[ií]o|no visible)$/i.test(String(e.producto).trim())).length;
      ciclos.push({m,p,sig,vs,ing,cant,costo,foto,conProd,total:esp.length});
    });
  });
  ciclos.sort((a,b)=>ini(b.p).localeCompare(ini(a.p)));
  const fmtH=(p)=>p.fecha+(p.hora?" · "+p.hora.slice(0,5):"");
  return(
    <div>
      <div className="filtro-bar">
        <span className="filtro-label"><Icon name="filter" size={13}/> Máquina:</span>
        <select value={maqF} onChange={e=>setMaqF(e.target.value)}>
          <option value="todas">Todas</option>
          {maqs.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
        </select>
      </div>
      <div style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>Cada foto de abastecimiento abre un ciclo que dura hasta la siguiente foto. Las ventas de Atento se asignan al ciclo por fecha.</div>
      <div className="section">
        <div className="section-header"><h3>Historial de planogramas ({ciclos.length})</h3></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Máquina</th><th>Inicio</th><th>Fin</th><th>Registrado por</th><th>Espirales</th><th>Ventas</th><th>Ingreso</th><th>Costo</th><th></th></tr></thead>
          <tbody>
            {ciclos.length===0?<tr><td colSpan={9} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Aún no hay planogramas registrados</td></tr>
            :ciclos.map(c=>(
              <tr key={c.p.id}>
                <td><strong>{c.m.nombre}</strong></td>
                <td>{fmtH(c.p)}</td>
                <td>{c.sig?fmtH(c.sig):<span className="badge green">Vigente</span>}</td>
                <td style={{color:"var(--muted)"}}>{c.p.usuarioNombre||"—"}</td>
                <td>{c.conProd}/{c.total}</td>
                <td>{c.cant}</td>
                <td>{fmt(c.ing)}</td>
                <td style={{color:"var(--red)"}}>{c.costo>0?fmt(c.costo):"—"}</td>
                <td><div style={{display:"flex",gap:5}}>
                  <button className="btn btn-secondary btn-sm" onClick={()=>setDet(c)}>Detalle</button>
                  {c.foto?.url&&<button className="btn btn-secondary btn-sm" onClick={()=>setZoom(c.foto.url)}>📷</button>}
                </div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
      {det&&<div className="modal-overlay"><div className="modal" style={{maxWidth:560}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}><h3 style={{margin:0}}>{det.m.nombre} · {fmtH(det.p)}</h3><CloseBtn onClick={()=>setDet(null)}/></div>
        <div style={{fontSize:12,color:"var(--muted)",marginBottom:8}}>{det.sig?"Hasta "+fmtH(det.sig):"Planograma vigente"} · {det.cant} ventas · {fmt(det.ing)}</div>
        <div style={{maxHeight:380,overflow:"auto"}}><table>
          <thead><tr><th>Espiral</th><th>Producto</th><th>Ventas</th><th>Ingreso</th></tr></thead>
          <tbody>{(det.p.espirales||[]).map((e,i)=>{
            const vs=det.vs.filter(v=>String(parseInt(v.espiral,10))===String(parseInt(e.espiral,10)));
            return(<tr key={i}><td>{e.espiral}</td><td>{e.producto||"—"}</td><td>{vs.reduce((t,v)=>t+(v.cantidad||0),0)}</td><td>{fmt(vs.reduce((t,v)=>t+(v.ingreso||0),0))}</td></tr>);
          })}</tbody>
        </table></div>
      </div></div>}
      {zoom&&<div className="modal-overlay" onClick={()=>setZoom(null)} style={{cursor:"zoom-out"}}><img src={zoom} alt="Foto" style={{maxWidth:"95vw",maxHeight:"92vh",borderRadius:10}}/></div>}
    </div>
  );
}

// ─── MAPA DE MÁQUINAS: ubicación de cada máquina en un mapa (OpenStreetMap + Leaflet, gratis) ───
function parseCoordenadas(t){
  let s=String(t||"").trim();if(!s)return null;
  try{s=decodeURIComponent(s);}catch(e){/* se usa tal cual */}
  const pats=[/@(-?\d+\.?\d*),\s*(-?\d+\.?\d*)/,/!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/,/[?&](?:q|ll|query|destination)=(-?\d+\.?\d*)[,\s+]+(-?\d+\.?\d*)/,/^\s*(-?\d+\.?\d*)\s*[,;\s]\s*(-?\d+\.?\d*)\s*$/];
  for(const re of pats){const m=s.match(re);if(m){const la=+m[1],ln=+m[2];if(la>=-90&&la<=90&&ln>=-180&&ln<=180)return{lat:la,lng:ln};}}
  return null;
}
function CampoCoordenadas({lat,lng,onChange}){
  const [txt,setTxt]=useState("");const [msg,setMsg]=useState("");
  const ok=lat!==""&&lat!=null&&lng!==""&&lng!=null;
  const pegar=(v)=>{setTxt(v);const c=parseCoordenadas(v);if(c){onChange(String(c.lat),String(c.lng));setMsg("✓ Ubicación leída");}else setMsg(v.trim()?"No pude leer coordenadas. Si es un enlace corto (maps.app.goo.gl), ábrelo y copia la dirección completa del navegador, o en Google Maps haz clic derecho sobre el punto y copia las coordenadas.":"");};
  const gps=()=>{
    if(typeof navigator==="undefined"||!navigator.geolocation){setMsg("Este navegador no permite obtener la ubicación.");return;}
    setMsg("Obteniendo ubicación…");
    navigator.geolocation.getCurrentPosition(
      (pos)=>{onChange(pos.coords.latitude.toFixed(6),pos.coords.longitude.toFixed(6));setMsg("✓ Ubicación actual tomada (precisión de unos "+Math.round(pos.coords.accuracy)+" m). Hazlo estando junto a la máquina.");},
      ()=>setMsg("No se pudo obtener la ubicación: permite el acceso al GPS en el navegador."),
      {enableHighAccuracy:true,timeout:15000});
  };
  return(
    <div className="form-group">
      <label>📍 Ubicación en el mapa {ok&&<span className="badge green">fijada</span>}</label>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:6}}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={gps}>📍 Usar mi ubicación actual</button>
        {ok&&<a className="btn btn-secondary btn-sm" href={"https://www.google.com/maps?q="+lat+","+lng} target="_blank" rel="noopener noreferrer">Ver en Google Maps</a>}
        {ok&&<button type="button" className="btn btn-secondary btn-sm" onClick={()=>{onChange("","");setMsg("");setTxt("");}}>Quitar</button>}
      </div>
      <input value={txt} onChange={e=>pegar(e.target.value)} placeholder="O pega un enlace de Google Maps o las coordenadas (-16.4090, -71.5375)"/>
      {ok&&<div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>Latitud {lat} · Longitud {lng}</div>}
      {msg&&<div style={{fontSize:11,marginTop:4,color:msg.startsWith("✓")?"var(--green)":"var(--muted)"}}>{msg}</div>}
    </div>
  );
}
let _leafletP=null;
function cargarLeaflet(){
  if(typeof window==="undefined")return Promise.reject(new Error("Sin ventana"));
  if(window.L&&window.L.map)return Promise.resolve(window.L);
  if(_leafletP)return _leafletP;
  _leafletP=new Promise((res,rej)=>{
    const base="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/";
    if(!document.getElementById("leaflet-css")){const l=document.createElement("link");l.id="leaflet-css";l.rel="stylesheet";l.href=base+"leaflet.min.css";document.head.appendChild(l);}
    const sc=document.createElement("script");sc.src=base+"leaflet.min.js";
    sc.onload=()=>{if(window.L&&window.L.map)res(window.L);else{_leafletP=null;rej(new Error("El mapa no se pudo iniciar"));}};
    sc.onerror=()=>{_leafletP=null;rej(new Error("No se pudo descargar el mapa (revisa tu conexión)"));};
    document.head.appendChild(sc);
    setTimeout(()=>{if(!(window.L&&window.L.map)){_leafletP=null;rej(new Error("El mapa tardó demasiado en cargar"));}},10000);
  });
  return _leafletP;
}
const escHtml=(t)=>String(t==null?"":t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function MapaMaquinas({data,save}){
  const hoy=ahoraLocal().fecha;
  const divRef=useRef(null);const mapRef=useRef(null);const capaRef=useRef(null);const marcRef=useRef({});const ajusteRef=useRef("");
  const [estado,setEstado]=useState("cargando");const [errMsg,setErrMsg]=useState("");
  const [fijar,setFijar]=useState(null);
  const nZonas=(data.zonas||[]).length;
  const dias=(f)=>Math.max(0,Math.round((new Date(hoy+"T12:00:00")-new Date(f+"T12:00:00"))/86400000));
  const num=(v)=>(v===null||v===undefined||v==="")?NaN:+v;
  const info=(data.maquinas||[]).filter(m=>m.activa!==false).map(m=>{
    const fs=[...(data.planogramas||[]).filter(p=>p.maquinaId===m.id).map(p=>p.fecha),...(data.recargas||[]).filter(r=>r.maquinaId===m.id).map(r=>r.fecha)].filter(Boolean).sort();
    const ult=fs[fs.length-1]||null;const d=ult?dias(ult):null;
    const esCaf=m.tipo==="cafetera";
    const color=esCaf?"#2563eb":d===null?"#dc2626":d<=7?"#16a34a":d<=14?"#f59e0b":"#dc2626";
    const la=num(m.lat),ln=num(m.lng);
    return{m,ult,d,color,esCaf,la,ln,ok:Number.isFinite(la)&&Number.isFinite(ln)&&!(la===0&&ln===0)};
  }).sort((a,b)=>(a.m.nombre||"").localeCompare(b.m.nombre||""));
  const conMapa=info.filter(x=>x.ok),sinMapa=info.filter(x=>!x.ok);
  const llave=JSON.stringify(info.map(x=>[x.m.id,x.m.nombre,x.la,x.ln,x.color,x.d]));
  const llaveUbic=JSON.stringify(conMapa.map(x=>[x.m.id,x.la,x.ln]));
  useEffect(()=>{
    let vivo=true;
    cargarLeaflet().then(L=>{
      if(!vivo||!divRef.current)return;
      if(!mapRef.current){
        mapRef.current=L.map(divRef.current).setView([-16.4,-71.53],6);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(mapRef.current);
        capaRef.current=L.layerGroup().addTo(mapRef.current);
      }
      setEstado("listo");
    }).catch(e=>{if(vivo){setEstado("error");setErrMsg(e.message||"Error");}});
    return()=>{vivo=false;};
  },[]);
  useEffect(()=>()=>{if(mapRef.current){try{mapRef.current.remove();}catch(e){/* nada */}mapRef.current=null;}},[]);
  useEffect(()=>{
    if(estado!=="listo"||!mapRef.current||!capaRef.current||!window.L)return;
    const L=window.L;const capa=capaRef.current;capa.clearLayers();marcRef.current={};const pts=[];
    conMapa.forEach(x=>{
      const hace=x.esCaf?"Cafetera":x.ult?"Último abastecimiento: "+fechaDMY(x.ult)+" (hace "+x.d+" día"+(x.d===1?"":"s")+")":"Sin abastecimientos registrados";
      const html="<div style='min-width:170px'><strong>"+escHtml(x.m.nombre)+"</strong>"+(x.m.ubicacion?"<br>"+escHtml(x.m.ubicacion):"")+(nZonas>1&&x.m.zona?"<br><span style='color:#6b7280'>Zona: "+escHtml(x.m.zona)+"</span>":"")+"<br>"+escHtml(hace)+"<br><a href='https://www.google.com/maps?q="+x.la+","+x.ln+"' target='_blank' rel='noopener noreferrer'>Abrir en Google Maps</a></div>";
      const mk=L.circleMarker([x.la,x.ln],{radius:11,color:"#ffffff",weight:3,fillColor:x.color,fillOpacity:1}).addTo(capa);
      mk.bindTooltip(escHtml(x.m.nombre),{permanent:true,direction:"top",offset:[0,-10],className:"mapa-etiqueta"});
      mk.bindPopup(html);
      marcRef.current[x.m.id]=mk;pts.push([x.la,x.ln]);
    });
    if(ajusteRef.current!==llaveUbic){
      ajusteRef.current=llaveUbic;
      if(pts.length>1)mapRef.current.fitBounds(pts,{padding:[40,40],maxZoom:15});
      else if(pts.length===1)mapRef.current.setView(pts[0],15);
    }
    setTimeout(()=>{if(mapRef.current)mapRef.current.invalidateSize();},60);
  },[estado,llave]);
  const ir=(x)=>{if(!mapRef.current||!x.ok)return;mapRef.current.setView([x.la,x.ln],17);const mk=marcRef.current[x.m.id];if(mk)mk.openPopup();};
  const guardar=async()=>{
    const f=fijar;if(!f)return;
    const vacio=f.lat===""||f.lng==="";
    await save("maquinas",f.m.id,{...f.m,lat:vacio?null:+f.lat,lng:vacio?null:+f.lng});
    setFijar(null);
  };
  const badgeD=(x)=>x.esCaf?<span className="badge">Cafetera</span>:x.d===null?<span className="badge red">Sin abastecer</span>:x.d===0?<span className="badge green">Hoy</span>:<span className={"badge "+(x.d<=7?"green":x.d<=14?"amber":"red")}>hace {x.d} d</span>;
  return(
    <div>
      <style>{".mapa-etiqueta{background:rgba(255,255,255,.93);border:none;box-shadow:0 1px 4px rgba(0,0,0,.3);font-weight:700;font-size:11px;padding:1px 6px;color:#111}.mapa-etiqueta:before{display:none}"}</style>
      <div style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>Muestra dónde está cada máquina. Las máquinas no se mueven, así que el mapa siempre refleja la ubicación guardada: cuando registras una máquina nueva con su ubicación (en <strong>Máquinas</strong>), aparece sola aquí. El color indica cuándo se abasteció por última vez.</div>
      <div style={{display:"flex",gap:14,flexWrap:"wrap",alignItems:"flex-start"}}>
        <div style={{flex:"2 1 460px",minWidth:280}}>
          <div className="section" style={{padding:0,overflow:"hidden"}}>
            <div ref={divRef} style={{height:480,width:"100%",background:"#e5e7eb",position:"relative",zIndex:0,isolation:"isolate"}}/>
            {estado==="cargando"&&<div style={{padding:12,fontSize:12,color:"var(--muted)"}}>Cargando mapa…</div>}
            {estado==="error"&&<div style={{padding:12,fontSize:12,color:"var(--red)"}}>⚠️ {errMsg}. Mientras tanto puedes abrir cada máquina en Google Maps desde la lista.</div>}
            <div style={{padding:"8px 14px",fontSize:11,color:"var(--muted)",display:"flex",gap:12,flexWrap:"wrap"}}>
              <span><span style={{color:"#16a34a"}}>●</span> abastecida hace 7 días o menos</span><span><span style={{color:"#f59e0b"}}>●</span> 8 a 14 días</span><span><span style={{color:"#dc2626"}}>●</span> más de 14 días o sin registro</span><span><span style={{color:"#2563eb"}}>●</span> cafetera</span>
            </div>
          </div>
        </div>
        <div style={{flex:"1 1 280px",minWidth:260}}>
          <div className="section">
            <div className="section-header"><h3>Máquinas ({info.length})</h3></div>
            <div style={{maxHeight:480,overflow:"auto"}}>
              {info.length===0&&<div style={{padding:16,color:"var(--muted)",fontSize:12}}>No hay máquinas</div>}
              {info.map(x=>(
                <div key={x.m.id} style={{padding:"9px 14px",borderBottom:"1px solid var(--border)",display:"flex",gap:8,alignItems:"center"}}>
                  <div style={{flex:1,minWidth:0,cursor:x.ok?"pointer":"default"}} onClick={()=>ir(x)}>
                    <div style={{fontWeight:700,fontSize:13}}><span style={{color:x.ok?x.color:"#9ca3af"}}>●</span> {x.m.nombre}</div>
                    <div style={{fontSize:11,color:"var(--muted)"}}>{x.m.ubicacion||"Sin ubicación escrita"}{nZonas>1&&x.m.zona?" · "+x.m.zona:""}</div>
                    <div style={{marginTop:3}}>{badgeD(x)}{!x.ok&&<span className="badge" style={{marginLeft:4}}>Sin ubicación en el mapa</span>}</div>
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={()=>setFijar({m:x.m,lat:x.ok?String(x.la):"",lng:x.ok?String(x.ln):""})}>{x.ok?"Cambiar":"Fijar"}</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {sinMapa.length>0&&<div className="info-box" style={{fontSize:12,marginTop:10}}>📍 {sinMapa.length} máquina{sinMapa.length===1?"":"s"} aún no tiene{sinMapa.length===1?"":"n"} ubicación en el mapa. Pulsa <strong>Fijar</strong> en la lista (o edítala en <strong>Máquinas</strong>) y usa «Usar mi ubicación actual» estando junto a la máquina, o pega el enlace de Google Maps.</div>}
      {fijar&&<div className="modal-overlay"><div className="modal" style={{maxWidth:520}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}><h3 style={{margin:0}}>Ubicación de {fijar.m.nombre}</h3><CloseBtn onClick={()=>setFijar(null)}/></div>
        <CampoCoordenadas lat={fijar.lat} lng={fijar.lng} onChange={(la,ln)=>setFijar(f=>({...f,lat:la,lng:ln}))}/>
        <div style={{display:"flex",gap:8,justifyContent:"flex-end",marginTop:10}}>
          <button className="btn btn-secondary" onClick={()=>setFijar(null)}>Cancelar</button>
          <button className="btn btn-primary" onClick={guardar}>Guardar ubicación</button>
        </div>
      </div></div>}
    </div>
  );
}

// ─── FECHAS DE ABASTECIMIENTO: cuándo se abasteció cada máquina (fotos de recarga + registros manuales) ───
function FechasAbastecimiento({data}){
  const hoy=ahoraLocal().fecha;
  const [maqF,setMaqF]=useState("todas");
  const [rango,setRango]=useState(30);
  const desde=rango===0?"0000-00-00":sumarDias(hoy,-(rango-1));
  const maqs=(data.maquinas||[]).filter(m=>m.activa&&m.tipo!=="cafetera"&&!(data.cafeteras||[]).some(c=>c.maquinaId===m.id));
  const ids=new Set(maqs.map(m=>m.id));
  // Un abastecimiento = una máquina en un día. Se juntan fotos leídas, fotos por leer y registros manuales.
  const eventos={};
  const agregar=(maquinaId,fecha,hora,quien,origen)=>{
    if(!ids.has(maquinaId)||!fecha)return;
    const k=maquinaId+"|"+fecha;
    const e=eventos[k]||(eventos[k]={maquinaId,fecha,hora:hora||"",quien:"",origenes:[]});
    if(hora&&(!e.hora||hora<e.hora))e.hora=hora;
    if(quien&&!e.quien)e.quien=quien;
    if(!e.origenes.includes(origen))e.origenes.push(origen);
  };
  (data.planogramas||[]).forEach(p=>agregar(p.maquinaId,p.fecha,p.hora,p.usuarioNombre,"Foto leída"));
  (data.fotosMaquina||[]).filter(f=>!f.planogramaId&&f.estado!=="leida").forEach(f=>agregar(f.maquinaId,f.fecha,f.hora,f.usuarioNombre,"Foto por leer"));
  (data.recargas||[]).forEach(r=>agregar(r.maquinaId,r.fecha,r.hora,r.registradoPor,"Registro manual"));
  const todos=Object.values(eventos);
  const enRango=todos.filter(e=>e.fecha>=desde&&e.fecha<=hoy&&(maqF==="todas"||e.maquinaId===maqF));
  const lista=[...enRango].sort((a,b)=>(b.fecha+(b.hora||"")).localeCompare(a.fecha+(a.hora||"")));
  const nombre=(id)=>(maqs.find(m=>m.id===id)||{}).nombre||"—";
  const dias=(f)=>Math.max(0,Math.round((new Date(hoy+"T12:00:00")-new Date(f+"T12:00:00"))/86400000));
  const resumen=maqs.filter(m=>maqF==="todas"||m.id===maqF).map(m=>{
    const mine=todos.filter(e=>e.maquinaId===m.id).sort((a,b)=>b.fecha.localeCompare(a.fecha));
    const enR=mine.filter(e=>e.fecha>=desde&&e.fecha<=hoy);
    const ult=mine[0]||null;
    let cada=null;
    if(enR.length>=2){const fs=enR.map(e=>e.fecha).sort();cada=Math.round(dias(fs[0])-dias(fs[fs.length-1]))/(fs.length-1);}
    return{m,ult,n:enR.length,cada,d:ult?dias(ult.fecha):null};
  }).sort((a,b)=>(b.d===null?9999:b.d)-(a.d===null?9999:a.d));
  // Cuadrícula día por día (solo cuando el rango es corto)
  const colsDias=[];
  if(rango>0&&rango<=30)for(let i=rango-1;i>=0;i--)colsDias.push(sumarDias(hoy,-i));
  const hecho=new Set(enRango.map(e=>e.maquinaId+"|"+e.fecha));
  const badgeDias=(d)=>d===null?<span className="badge red">Sin registros</span>:d===0?<span className="badge green">Hoy</span>:<span className={"badge "+(d<=7?"green":d<=14?"amber":"red")}>hace {d} día{d===1?"":"s"}</span>;
  return(
    <div>
      <div className="filtro-bar">
        <span className="filtro-label"><Icon name="filter" size={13}/> Máquina:</span>
        <select value={maqF} onChange={e=>setMaqF(e.target.value)}>
          <option value="todas">Todas</option>
          {maqs.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
        </select>
        <span className="filtro-label" style={{marginLeft:8}}>Período:</span>
        <select value={rango} onChange={e=>setRango(+e.target.value)}>
          <option value={14}>Últimos 14 días</option>
          <option value={30}>Últimos 30 días</option>
          <option value={90}>Últimos 90 días</option>
          <option value={0}>Todo el historial</option>
        </select>
      </div>
      <div style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>Cada fecha sale de las fotos de recarga (planograma) que sube el abastecedor y de los registros manuales de «Máquinas por abastecer». Si una máquina se abasteció dos veces el mismo día, cuenta una sola vez.</div>

      <div className="section">
        <div className="section-header"><h3>Último abastecimiento por máquina</h3></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Máquina</th><th>Último abastecimiento</th><th>Hace</th><th>Veces en el período</th><th>Promedio</th></tr></thead>
          <tbody>
            {resumen.length===0?<tr><td colSpan={5} style={{textAlign:"center",color:"var(--muted)",padding:20}}>No hay máquinas</td></tr>
            :resumen.map(r=>(
              <tr key={r.m.id}>
                <td><strong>{r.m.nombre}</strong><div style={{fontSize:11,color:"var(--muted)"}}>{r.m.ubicacion||""}</div></td>
                <td>{r.ult?fechaDMY(r.ult.fecha)+(r.ult.hora?" · "+r.ult.hora.slice(0,5):""):"—"}</td>
                <td>{badgeDias(r.d)}</td>
                <td>{r.n}</td>
                <td style={{color:"var(--muted)"}}>{r.cada?"cada "+r.cada.toFixed(1).replace(/\.0$/,"")+" días":"—"}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>

      {colsDias.length>0&&resumen.length>0&&<div className="section">
        <div className="section-header"><h3>Calendario de abastecimientos</h3></div>
        <div style={{overflowX:"auto",padding:"4px 14px 12px"}}>
          <table style={{borderCollapse:"collapse",fontSize:11}}>
            <thead><tr><th style={{textAlign:"left",padding:"4px 8px",position:"sticky",left:0,background:"var(--surface)"}}>Máquina</th>
              {colsDias.map(f=><th key={f} style={{padding:"4px 3px",fontWeight:f===hoy?800:500,color:f===hoy?"var(--accent)":"var(--muted)",minWidth:22,textAlign:"center"}}>{f.slice(8)}<div style={{fontSize:9}}>{f.slice(5,7)}</div></th>)}
            </tr></thead>
            <tbody>{resumen.map(r=>(
              <tr key={r.m.id}>
                <td style={{padding:"4px 8px",whiteSpace:"nowrap",position:"sticky",left:0,background:"var(--surface)"}}>{r.m.nombre}</td>
                {colsDias.map(f=>{const ok=hecho.has(r.m.id+"|"+f);return <td key={f} title={fechaDMY(f)+(ok?" · abastecida":"")} style={{padding:2,textAlign:"center"}}><div style={{width:18,height:18,borderRadius:5,margin:"0 auto",background:ok?"var(--green)":"rgba(0,0,0,.06)",color:"#fff",fontSize:11,lineHeight:"18px"}}>{ok?"✓":""}</div></td>;})}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>}

      <div className="section">
        <div className="section-header"><h3>Lista de fechas ({lista.length})</h3></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Fecha</th><th>Máquina</th><th>Hora</th><th>Registrado por</th><th>Origen</th></tr></thead>
          <tbody>
            {lista.length===0?<tr><td colSpan={5} style={{textAlign:"center",color:"var(--muted)",padding:20}}>No hay abastecimientos en este período</td></tr>
            :lista.map(e=>(
              <tr key={e.maquinaId+e.fecha}>
                <td><strong>{fechaDMY(e.fecha)}</strong></td>
                <td>{nombre(e.maquinaId)}</td>
                <td style={{color:"var(--muted)"}}>{e.hora?e.hora.slice(0,5):"—"}</td>
                <td style={{color:"var(--muted)"}}>{e.quien||"—"}</td>
                <td>{e.origenes.map(o=><span key={o} className={"badge "+(o==="Foto leída"?"green":o==="Foto por leer"?"amber":"")} style={{marginRight:4}}>{o}</span>)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </div>
  );
}

// ─── ALERTAS DE VENCIMIENTO: almacén (lotes) y máquinas (último registro de stock) ───────────
const diasAvisoVenc=()=>{try{const v=parseInt(localStorage.getItem("gamatic_dias_venc"),10);return v>0?v:30;}catch(_){return 30;}};
const guardarDiasAvisoVenc=(n)=>{try{localStorage.setItem("gamatic_dias_venc",String(n));}catch(_){}};
function alertasVencimiento(data,dias){
  const out=[];
  const nom=(id)=>(data.productos||[]).find(p=>p.id===id)?.nombre||"—";
  (data.lotes||[]).forEach(l=>{
    if(!(l.cantidadActual>0)||!l.fechaVencimiento)return;
    const d=diasHasta(l.fechaVencimiento);
    if(d>dias)return;
    out.push({tipo:"almacen",id:"l"+l.id,lote:l,productoId:l.productoId,nombre:nom(l.productoId),lugar:"Almacén",fecha:l.fechaVencimiento,dias:d,cantidad:l.cantidadActual,detalle:l.proveedorNombre||""});
  });
  const ult={};
  [...(data.stockMaquina||[])].sort((a,b)=>(a.fecha||"").localeCompare(b.fecha||"")).forEach(r=>{(r.registros||[]).forEach(g=>{ult[r.maquinaId+"|"+g.productoId]={r,g};});});
  Object.entries(ult).forEach(([k,{r,g}])=>{
    if(!g.fechaVenc)return;
    const cant=g.stockFinal!=null?g.stockFinal:(g.traslado||0);
    if(!(cant>0))return;
    const d=diasHasta(g.fechaVenc);
    if(d>dias)return;
    const m=(data.maquinas||[]).find(x=>x.id===r.maquinaId);
    out.push({tipo:"maquina",id:"m"+k,productoId:g.productoId,nombre:nom(g.productoId),lugar:m?String(m.nombre).trim():"Máquina",fecha:g.fechaVenc,dias:d,cantidad:cant,detalle:"Último registro "+(r.fecha||"")});
  });
  return out.sort((a,b)=>a.dias-b.dias);
}
const badgeDiasVenc=(d)=>d<0?<span className="badge red">Vencido hace {-d} d</span>:d<=7?<span className="badge red">{d===0?"Vence hoy":d+" días"}</span>:d<=30?<span className="badge amber">{d} días</span>:<span className="badge green">{d} días</span>;
function AlertasVencimiento({data,limite=10}){
  const dias=diasAvisoVenc();
  const al=alertasVencimiento(data,dias);
  if(!al.length)return null;
  return(
    <div className="section" style={{marginBottom:14,border:"1px solid rgba(239,68,68,.3)"}}>
      <div className="section-header"><h3>⏰ Retirar pronto — vencen en {dias} días o ya vencieron ({al.length})</h3></div>
      <div className="table-wrap"><table>
        <thead><tr><th>Producto</th><th>Dónde está</th><th>Vence</th><th>Unidades</th></tr></thead>
        <tbody>{al.slice(0,limite).map(a=>(<tr key={a.id}><td><strong>{a.nombre}</strong>{a.detalle&&<div style={{fontSize:10,color:"var(--muted)"}}>{a.detalle}</div>}</td><td>{a.lugar}</td><td>{a.fecha}<div>{badgeDiasVenc(a.dias)}</div></td><td>{a.cantidad}</td></tr>))}</tbody>
      </table></div>
      {al.length>limite&&<div style={{padding:"8px 16px",fontSize:11,color:"var(--muted)"}}>y {al.length-limite} más en Productos → Lotes y proveedores → Por vencer.</div>}
    </div>
  );
}

// ─── LOTES Y PROVEEDORES ──────────────────────────────────────────────────────
function diasHasta(f){return f?Math.ceil((new Date(f+"T00:00:00")-new Date(ahoraLocal().fecha+"T00:00:00"))/86400000):null;}
function calcularProveedores(lotes,movs,productos,pesos){
  const merma={};
  (movs||[]).forEach(m=>{if(m.tipo==="merma"||m.tipo==="devolucion")merma[m.loteId]=(merma[m.loteId]||0)+(m.cantidad||0);});
  const porProd={};
  (lotes||[]).forEach(l=>{
    const pv=l.proveedorNombre||"Sin asignar";
    const P=(porProd[l.productoId]=porProd[l.productoId]||{});
    const r=(P[pv]=P[pv]||{proveedor:pv,comprado:0,valor:0,merma:0,vidaSum:0,vidaN:0,ultFecha:"",ultPrecio:null});
    r.comprado+=l.cantidadInicial||0;r.valor+=(l.cantidadInicial||0)*(+l.costoUnitario||0);r.merma+=merma[l.id]||0;
    if(!l.inicial&&l.fechaIngreso&&l.fechaVencimiento){r.vidaSum+=(new Date(l.fechaVencimiento)-new Date(l.fechaIngreso))/86400000;r.vidaN++;}
    if((l.fechaIngreso||"")>=r.ultFecha){r.ultFecha=l.fechaIngreso||"";r.ultPrecio=+l.costoUnitario||0;}
  });
  const wt=(pesos.precio||0)+(pesos.vida||0)+(pesos.calidad||0)||1;
  const out=[];
  Object.entries(porProd).forEach(([pid,P])=>{
    const filas=Object.values(P).map(r=>({...r,precioProm:r.comprado?r.valor/r.comprado:0,vida:r.vidaN?r.vidaSum/r.vidaN:null,mermaPct:r.comprado?r.merma/r.comprado*100:0}));
    const conPrecio=filas.filter(f=>f.precioProm>0).map(f=>f.precioProm);
    const minP=conPrecio.length?Math.min(...conPrecio):0;
    const maxV=Math.max(0,...filas.map(f=>f.vida||0));
    filas.forEach(f=>{
      const sp=f.precioProm>0&&minP>0?minP/f.precioProm:0.5;
      const sv=f.vida!=null&&maxV>0?f.vida/maxV:0.5;
      const sc=Math.max(0,1-f.mermaPct/100);
      f.puntaje=100*((pesos.precio||0)*sp+(pesos.vida||0)*sv+(pesos.calidad||0)*sc)/wt;
    });
    filas.sort((a,b)=>b.puntaje-a.puntaje);
    out.push({productoId:pid,producto:(productos||[]).find(x=>x.id===pid)?.nombre||"—",filas});
  });
  return out.sort((a,b)=>a.producto.localeCompare(b.producto));
}
// ─── Sesión: se conserva al actualizar la página y se cierra tras 3 horas sin uso ───
const SESION_KEY="gamatic_sesion";
const SESION_MS=3*60*60*1000;
function leerSesion(){
  try{
    const j=JSON.parse(localStorage.getItem(SESION_KEY)||"null");
    if(j&&j.rol&&j.usuario&&Date.now()-(+j.t||0)<SESION_MS)return j;
    if(j)localStorage.removeItem(SESION_KEY);
  }catch(e){}
  return null;
}
function guardarSesion(p){
  try{const a=leerSesion()||{};localStorage.setItem(SESION_KEY,JSON.stringify({...a,...p,t:Date.now()}));}catch(e){}
}
function borrarSesion(){try{localStorage.removeItem(SESION_KEY);}catch(e){}}

function LotesProveedores({data,sesionUsuario=null,recargar=null,esAdmin=false,vistaInicial=null}){
  const [vista,setVista]=useState(vistaInicial||"ingresos");
  useEffect(()=>{if(vistaInicial)setVista(vistaInicial);},[vistaInicial]);
  const [ingAbierto,setIngAbierto]=useState(null);
  const [editIng,setEditIng]=useState(null); // {ing,proveedorId,factura,lineas:[{loteId,productoId,nombre,cantidad,costo,fechaVenc,salido,nuevo,quitar}]}
  const [guardandoIng,setGuardandoIng]=useState(false);
  const [ingProv,setIngProv]=useState("todos");
  const [diasAviso,setDiasAviso]=useState(diasAvisoVenc());
  const [q,setQ]=useState("");
  const [soloStock,setSoloStock]=useState(true);
  const [movs,setMovs]=useState([]);
  const [error,setError]=useState("");
  const [modal,setModal]=useState(null); // {lote,tipo,cantidad,motivo,nota}
  const [guardando,setGuardando]=useState(false);
  const [pesos,setPesos]=useState({precio:40,vida:30,calidad:30});
  const [prodSel,setProdSel]=useState("todos");
  const usuario=sesionUsuario?.nombre||"";
  const cargarMovs=async()=>{
    const {data:rows,error:e}=await supabase.from("lotes_movimientos").select("*").order("created_at",{ascending:false}).limit(5000);
    if(e)setError("No se pudieron cargar los movimientos: "+(e.message||""));else{setError("");setMovs(toCamel(rows||[]));}
  };
  useEffect(()=>{cargarMovs();},[data.lotes]);
  const prodDe=(id)=>(data.productos||[]).find(p=>p.id===id);
  const lotes=data.lotes||[];
  const lista=lotes.filter(l=>{
    if(soloStock&&!(l.cantidadActual>0))return false;
    const n=(prodDe(l.productoId)?.nombre||"")+" "+(l.proveedorNombre||"")+" "+(l.factura||"");
    return !q||n.toLowerCase().includes(q.toLowerCase());
  }).sort((a,b)=>(a.fechaVencimiento||"9999").localeCompare(b.fechaVencimiento||"9999"));
  const badgeVenc=(f)=>{
    const d=diasHasta(f);
    if(d===null)return <span className="badge" style={{opacity:.7}}>Sin fecha</span>;
    if(d<0)return <span className="badge red">Vencido hace {-d} d</span>;
    if(d<=30)return <span className="badge red">{d} días</span>;
    if(d<=60)return <span className="badge amber">{d} días</span>;
    return <span className="badge green">{d} días</span>;
  };
  const conStock=lotes.filter(l=>l.cantidadActual>0);
  const vencidos=conStock.filter(l=>diasHasta(l.fechaVencimiento)!==null&&diasHasta(l.fechaVencimiento)<0);
  const porVencer=conStock.filter(l=>{const d=diasHasta(l.fechaVencimiento);return d!==null&&d>=0&&d<=60;});
  const valorStock=conStock.reduce((t,l)=>t+l.cantidadActual*(+l.costoUnitario||0),0);
  const valorVencido=vencidos.reduce((t,l)=>t+l.cantidadActual*(+l.costoUnitario||0),0);
  const mermaRegistrada=movs.filter(m=>m.tipo==="merma"||m.tipo==="devolucion").reduce((t,m)=>{const l=lotes.find(x=>x.id===m.loteId);return t+(m.cantidad||0)*(l?+l.costoUnitario||0:0);},0);

  const abrirEditarIng=(i)=>{
    const ls=(data.lotes||[]).filter(l=>l.ingresoId===i.id);
    setEditIng({ing:i,proveedorId:i.proveedorId||"",factura:i.factura||"",lineas:ls.map(l=>({loteId:l.id,nuevo:false,productoId:l.productoId,nombre:prodDe(l.productoId)?.nombre||"—",cantidad:String(l.cantidadInicial),costo:String(l.costoUnitario??""),fechaVenc:l.fechaVencimiento||"",salido:(l.cantidadInicial||0)-(l.cantidadActual||0),quitar:false}))});
  };
  const guardarEdicionIng=async()=>{
    const e=editIng;if(!e||guardandoIng)return;
    const prov=(data.proveedores||[]).find(x=>x.id===e.proveedorId);
    if(!prov){alert("Elige el proveedor.");return;}
    const activas=e.lineas.filter(x=>!x.quitar);
    if(activas.length===0){alert("El lote debe tener al menos un producto.");return;}
    for(const x of activas){
      const n=+x.cantidad;
      if(!(n>0)){alert("Pon una cantidad mayor a 0 en «"+x.nombre+"».");return;}
      if(n<x.salido){alert("«"+x.nombre+"»: ya salieron "+x.salido+" unidades de este lote; la cantidad no puede ser menor.");return;}
    }
    setGuardandoIng(true);
    try{
      const usuarioE=sesionUsuario?.nombre||"";
      const {error:e0}=await supabase.from("ingresos_lote").update({proveedor_id:prov.id,proveedor_nombre:prov.nombre,factura:e.factura||null,editado_por:usuarioE,editado_en:new Date().toISOString()}).eq("id",e.ing.id);
      if(e0)throw e0;
      const afectados=new Set();
      for(const x of e.lineas){
        afectados.add(x.productoId);
        if(x.quitar&&x.loteId){const {error}=await supabase.from("lotes").delete().eq("id",x.loteId);if(error)throw error;continue;}
        if(x.quitar)continue;
        const n=+x.cantidad;
        if(x.nuevo){
          const idL=await crearLoteRPC({productoId:x.productoId,proveedorId:prov.id,proveedorNombre:prov.nombre,cantidad:n,costo:+x.costo||0,fechaIngreso:e.ing.fecha,fechaVenc:x.fechaVenc,factura:e.factura,nota:"Nuevo lote (agregado al editar)",usuario:usuarioE});
          const {error}=await supabase.from("lotes").update({ingreso_id:e.ing.id}).eq("id",idL);if(error)throw error;
        }else{
          const {error}=await supabase.from("lotes").update({cantidad_inicial:n,cantidad_actual:n-x.salido,costo_unitario:+x.costo||0,fecha_vencimiento:x.fechaVenc||null,proveedor_id:prov.id,proveedor_nombre:prov.nombre,factura:e.factura||null}).eq("id",x.loteId);
          if(error)throw error;
        }
      }
      for(const pid of afectados){
        await supabase.rpc("_sync_stock_producto",{p_producto:pid});
        // El costo del producto pasa a ser el promedio ponderado de sus lotes con stock
        const {data:ls}=await supabase.from("lotes").select("cantidad_actual,costo_unitario").eq("producto_id",pid).gt("cantidad_actual",0);
        const u=(ls||[]).reduce((t,l)=>t+l.cantidad_actual,0);
        if(u>0){
          const prom=(ls||[]).reduce((t,l)=>t+l.cantidad_actual*(+l.costo_unitario||0),0)/u;
          const p=prodDe(pid);
          if(p&&prom>0&&Math.abs(prom-(p.costo||0))>0.004)await supabase.from("productos").update({costo:+prom.toFixed(2)}).eq("id",pid);
        }
      }
      notificar("Lote actualizado");
      setEditIng(null);
      if(recargar)await recargar();
    }catch(err){alert("No se pudo guardar los cambios: "+(err.message||err));}
    setGuardandoIng(false);
  };
  const guardarMov=async()=>{
    const n=+modal.cantidad;
    if(!n||n<=0||n>modal.lote.cantidadActual)return;
    setGuardando(true);
    try{
      await moverLoteRPC({loteId:modal.lote.id,tipo:modal.tipo,cantidad:n,motivo:modal.motivo,usuario,nota:modal.nota});
      notificar("Baja registrada: "+n+" unidades ("+modal.motivo+")");
      setModal(null);
      if(recargar)await recargar();
    }catch(e){alert("No se pudo registrar: "+(e.message||""));}
    setGuardando(false);
  };

  const prov=useMemo(()=>calcularProveedores(lotes,movs,data.productos,pesos),[lotes,movs,data.productos,pesos]);
  const general=useMemo(()=>{
    const A={};
    prov.forEach(P=>{if(P.filas.length<2)return;P.filas.forEach(f=>{const r=(A[f.proveedor]=A[f.proveedor]||{proveedor:f.proveedor,pesoSum:0,pun:0,productos:0,comprado:0,valor:0,merma:0});r.pesoSum+=f.comprado||1;r.pun+=f.puntaje*(f.comprado||1);r.productos++;r.comprado+=f.comprado;r.valor+=f.valor;r.merma+=f.merma;});});
    return Object.values(A).map(r=>({...r,puntaje:r.pun/r.pesoSum,mermaPct:r.comprado?r.merma/r.comprado*100:0})).sort((a,b)=>b.puntaje-a.puntaje);
  },[prov]);
  const setPeso=(k,v)=>setPesos(p=>({...p,[k]:Math.max(0,Math.min(100,+v||0))}));
  const provVista=prodSel==="todos"?prov.filter(P=>P.filas.length>=2):prov.filter(P=>P.productoId===prodSel);

  return(
    <div>
      <div className="cards">
        {[["Valor en almacén",fmt(valorStock),"green",conStock.length+" lotes con stock"],["Por vencer (60 días)",String(porVencer.length),"amber","lotes"],["Vencidos con stock",String(vencidos.length),"red",fmt(valorVencido)+" en riesgo"],["Merma + devoluciones",fmt(mermaRegistrada),"red","registradas por lote"]].map(([l,v,c,sb])=>(
          <div key={l} className="card"><div className="card-label">{l}</div><div className={`card-value ${c}`}>{v}</div><div className="card-sub">{sb}</div></div>
        ))}
      </div>
      <div className="tabbar">
        {[["ingresos","🧾 Ingresos de lotes"],["lotes","📦 Lotes"],["vencer","⏰ Por vencer"],["proveedores","🏷️ Comparar proveedores"]].map(([k,l])=>(
          <button key={k} className={`tab-pill${vista===k?" active":""}`} onClick={()=>setVista(k)}>{l}</button>
        ))}
      </div>
      {error&&<div className="alert-box">{error}</div>}

      {editIng&&(()=>{
        const L=editIng.lineas;
        const setL=(i,c,v)=>setEditIng(e=>({...e,lineas:e.lineas.map((x,j)=>j===i?{...x,[c]:v}:x)}));
        const idsUsados=new Set(L.filter(x=>!x.quitar).map(x=>x.productoId));
        const disponibles=(data.productos||[]).filter(p=>!idsUsados.has(p.id)).sort((a,b)=>a.nombre.localeCompare(b.nombre));
        return(
        <div className="modal-overlay"><div className="modal" style={{maxWidth:820,width:"96%",maxHeight:"92vh",display:"flex",flexDirection:"column"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>✏️ Editar lote</h3><CloseBtn onClick={()=>setEditIng(null)}/></div>
          <div style={{fontSize:11,color:"var(--muted)",marginBottom:10}}>Registrado el {editIng.ing.fecha} a las {editIng.ing.hora||"—"} por {editIng.ing.usuarioNombre||"—"}. La fecha y hora originales no cambian. Al guardar se actualizan el stock y el costo de los productos.</div>
          <div className="form-row">
            <div className="form-group"><label>Proveedor</label>
              <select value={editIng.proveedorId} onChange={e=>setEditIng({...editIng,proveedorId:e.target.value})}>
                {(data.proveedores||[]).slice().sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||"")).map(pv=><option key={pv.id} value={pv.id}>{pv.nombre}</option>)}
              </select></div>
            <div className="form-group"><label>N° de recibo / factura</label><input value={editIng.factura} onChange={e=>setEditIng({...editIng,factura:e.target.value})}/></div>
          </div>
          <div style={{overflowY:"auto",flex:1,border:"1px solid var(--border)",borderRadius:10}}>
            <table style={{width:"100%"}}>
              <thead><tr><th>Producto</th><th style={{width:90}}>Cantidad</th><th style={{width:105}}>Costo unit.</th><th style={{width:145}}>Vencimiento</th><th style={{width:70}}>Ya salió</th><th style={{width:60}}></th></tr></thead>
              <tbody>
                {L.map((x,i)=>(
                  <tr key={i} style={{opacity:x.quitar?.4:1,textDecoration:x.quitar?"line-through":"none"}}>
                    <td><strong style={{fontSize:12}}>{x.nombre}</strong>{x.nuevo&&<span className="badge green" style={{marginLeft:6}}>nuevo</span>}</td>
                    <td><input type="number" min="0" disabled={x.quitar} value={x.cantidad} onChange={e=>setL(i,"cantidad",e.target.value)} style={{width:"100%",padding:"6px 8px"}}/></td>
                    <td><input type="number" min="0" step="0.01" disabled={x.quitar} value={x.costo} onChange={e=>setL(i,"costo",e.target.value)} style={{width:"100%",padding:"6px 8px"}}/></td>
                    <td><input type="date" disabled={x.quitar} value={x.fechaVenc||""} onChange={e=>setL(i,"fechaVenc",e.target.value)} style={{width:"100%",padding:"6px 8px"}}/></td>
                    <td style={{textAlign:"center",fontSize:12}}>{x.salido>0?<span style={{color:"var(--amber)"}}>{x.salido}</span>:"—"}</td>
                    <td>{x.salido>0&&!x.nuevo?null:<button className="btn btn-secondary btn-sm" title={x.quitar?"Restaurar":"Quitar del lote"} onClick={()=>x.nuevo?setEditIng(e=>({...e,lineas:e.lineas.filter((_,j)=>j!==i)})):setL(i,"quitar",!x.quitar)}>{x.quitar?"↩️":"🗑️"}</button>}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          <div style={{marginTop:10,display:"flex",gap:8,alignItems:"center"}}>
            <select value="" onChange={e=>{const p=(data.productos||[]).find(z=>z.id===e.target.value);if(p)setEditIng(ei=>({...ei,lineas:[...ei.lineas,{loteId:null,nuevo:true,productoId:p.id,nombre:p.nombre,cantidad:"",costo:String(p.costo||""),fechaVenc:"",salido:0,quitar:false}]}));}} style={{flex:1,padding:"8px 10px"}}>
              <option value="">➕ Agregar un producto al lote…</option>
              {disponibles.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </div>
          <div className="modal-actions" style={{marginTop:12,display:"flex",gap:8,justifyContent:"flex-end"}}>
            <button className="btn btn-secondary" onClick={()=>setEditIng(null)}>Cancelar</button>
            <button className="btn btn-primary" disabled={guardandoIng} onClick={guardarEdicionIng}>{guardandoIng?"Guardando…":"Guardar cambios"}</button>
          </div>
        </div></div>);
      })()}

      {vista==="ingresos"&&(()=>{
        const ings=(data.ingresosLote||[]).filter(i=>ingProv==="todos"||i.proveedorId===ingProv)
          .sort((a,b)=>((b.fecha||"")+(b.hora||"")).localeCompare((a.fecha||"")+(a.hora||"")));
        const lineasDe=(id)=>lotes.filter(l=>l.ingresoId===id);
        const provs=[...new Map((data.ingresosLote||[]).map(i=>[i.proveedorId,i.proveedorNombre])).entries()];
        return(
        <div className="section">
          <div className="section-header"><h3>Ingresos de lotes (un recibo = un lote)</h3>
            <select value={ingProv} onChange={e=>setIngProv(e.target.value)} style={{padding:"6px 8px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:12}}>
              <option value="todos">Todos los proveedores</option>{provs.map(([id,n])=><option key={id} value={id}>{n}</option>)}
            </select>
          </div>
          {ings.length===0
            ?<div style={{padding:30,textAlign:"center",color:"var(--muted)",fontSize:13}}>Aún no hay lotes registrados. Créalos en <strong>Productos y stock → 📦 Nuevo lote</strong>.</div>
            :<div className="table-wrap"><table>
              <thead><tr><th>Fecha</th><th>Hora</th><th>Proveedor</th><th>Recibo</th><th>Productos</th><th>Unidades</th><th>Costo total</th><th>Registró</th><th></th></tr></thead>
              <tbody>
                {ings.map(i=>{
                  const ls=lineasDe(i.id);const abierto=ingAbierto===i.id;
                  const uni=ls.reduce((t,l)=>t+(l.cantidadInicial||0),0);
                  const tot=ls.reduce((t,l)=>t+(l.cantidadInicial||0)*(+l.costoUnitario||0),0);
                  return(<Fragment key={i.id}>
                    <tr style={{cursor:"pointer"}} onClick={()=>setIngAbierto(abierto?null:i.id)}>
                      <td>{i.fecha}</td><td>{i.hora||"—"}</td><td><strong>{i.proveedorNombre}</strong></td><td>{i.tipoComprobante?i.tipoComprobante+" ":""}{i.factura||"—"}</td>
                      <td>{ls.length}</td><td>{uni}</td><td>{fmt(tot)}{i.totalComprobante!=null&&Math.abs(tot-(+i.totalComprobante))>0.05&&<div style={{fontSize:10,color:"var(--amber)"}}>comprobante: {fmt(i.totalComprobante)}</div>}</td><td style={{color:"var(--muted)"}}>{i.usuarioNombre||"—"}{i.editadoPor&&<div style={{fontSize:10,color:"var(--amber)"}}>✏️ editado por {i.editadoPor}</div>}</td>
                      <td style={{whiteSpace:"nowrap"}}><button className="btn btn-secondary btn-sm">{abierto?"▲ Ocultar":"▼ Ver productos"}</button>{esAdmin&&<button className="btn btn-secondary btn-sm" style={{marginLeft:4}} onClick={ev=>{ev.stopPropagation();abrirEditarIng(i);}}>✏️ Editar</button>}</td>
                    </tr>
                    {abierto&&<tr><td colSpan={9} style={{background:"rgba(0,0,0,.03)",padding:"8px 14px"}}>
                      <table style={{width:"100%"}}>
                        <thead><tr><th>Producto</th><th>Cantidad</th><th>Costo compra</th><th>Precio sugerido</th><th>Subtotal</th><th>Vence</th><th>Quedan</th></tr></thead>
                        <tbody>{ls.map(l=><tr key={l.id}><td>{prodDe(l.productoId)?.nombre||"—"}</td><td>{l.cantidadInicial}</td><td>{fmt(l.costoUnitario)}</td><td>{l.precioSugerido?fmt(l.precioSugerido):"—"}</td><td>{fmt((l.cantidadInicial||0)*(+l.costoUnitario||0))}</td><td>{l.fechaVencimiento||"Sin fecha"}</td><td>{l.cantidadActual}</td></tr>)}</tbody>
                      </table>
                    </td></tr>}
                  </Fragment>);
                })}
              </tbody>
            </table></div>}
        </div>);
      })()}

      {vista==="lotes"&&(
        <div className="section">
          <div className="section-header"><h3>Lotes del almacén</h3>
            <label style={{fontSize:11,color:"var(--muted)",display:"flex",gap:5,alignItems:"center"}}><input type="checkbox" checked={soloStock} onChange={e=>setSoloStock(e.target.checked)}/> Solo con stock</label>
          </div>
          <div style={{padding:"0 16px 12px"}}><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar producto, proveedor o factura..." style={{width:"100%"}}/></div>
          <div className="table-wrap"><table>
            <thead><tr><th>Producto</th><th>Proveedor</th><th>Ingreso</th><th>Vencimiento</th><th>Quedan</th><th>Costo</th><th>Valor</th><th></th></tr></thead>
            <tbody>
              {lista.length===0?<tr><td colSpan={8} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin lotes</td></tr>
              :lista.map(l=>(
                <tr key={l.id}>
                  <td><strong>{prodDe(l.productoId)?.nombre||"—"}</strong>{l.factura&&<div style={{fontSize:10,color:"var(--muted)"}}>Fact. {l.factura}</div>}{l.inicial&&<div style={{fontSize:10,color:"var(--muted)"}}>Lote inicial</div>}</td>
                  <td>{l.proveedorNombre||"Sin asignar"}</td>
                  <td style={{color:"var(--muted)"}}>{l.fechaIngreso||"—"}</td>
                  <td>{l.fechaVencimiento||"—"}<div>{badgeVenc(l.fechaVencimiento)}</div></td>
                  <td><strong>{l.cantidadActual}</strong><span style={{color:"var(--muted)",fontSize:10}}> / {l.cantidadInicial}</span></td>
                  <td>{fmt(l.costoUnitario)}</td>
                  <td>{fmt(l.cantidadActual*(+l.costoUnitario||0))}</td>
                  <td>{l.cantidadActual>0&&<button className="btn btn-secondary btn-sm" onClick={()=>setModal({lote:l,tipo:"merma",cantidad:"",motivo:diasHasta(l.fechaVencimiento)!==null&&diasHasta(l.fechaVencimiento)<0?"Vencido":"Dañado",nota:""})}>Merma / dev.</button>}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      )}

      {vista==="vencer"&&(()=>{
        const al=alertasVencimiento(data,diasAviso);
        return(
        <div className="section">
          <div className="section-header"><h3>Vencidos y por vencer ({al.length})</h3>
            <label style={{fontSize:11,color:"var(--muted)",display:"flex",gap:6,alignItems:"center"}}>Avisar con
              <select value={diasAviso} onChange={e=>{const n=+e.target.value;setDiasAviso(n);guardarDiasAvisoVenc(n);}}>{[15,30,45,60,90].map(n=><option key={n} value={n}>{n} días</option>)}</select>
            </label>
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th>Producto</th><th>Dónde está</th><th>Vencimiento</th><th>Unidades</th><th>Valor</th><th></th></tr></thead>
            <tbody>
              {al.map(a=>(
                <tr key={a.id}>
                  <td><strong>{a.nombre}</strong>{a.detalle&&<div style={{fontSize:10,color:"var(--muted)"}}>{a.detalle}</div>}</td>
                  <td>{a.lugar}</td>
                  <td>{a.fecha}<div>{badgeDiasVenc(a.dias)}</div></td>
                  <td>{a.cantidad}</td>
                  <td>{a.lote?fmt(a.cantidad*(+a.lote.costoUnitario||0)):"—"}</td>
                  <td>{a.lote?<button className="btn btn-secondary btn-sm" onClick={()=>setModal({lote:a.lote,tipo:"merma",cantidad:String(a.lote.cantidadActual),motivo:a.dias<0?"Vencido":"Por vencer",nota:""})}>Dar de baja</button>:<span style={{fontSize:10,color:"var(--muted)"}}>Retirar de la máquina</span>}</td>
                </tr>
              ))}
              {al.length===0&&<tr><td colSpan={6} style={{textAlign:"center",color:"var(--muted)",padding:20}}>✅ Nada vence en los próximos {diasAviso} días</td></tr>}
            </tbody>
          </table></div>
          <div style={{padding:"8px 16px",fontSize:11,color:"var(--muted)"}}>Las máquinas se toman del último registro de "Stock por máquina" con fecha de vencimiento.</div>
        </div>);
      })()}

      {vista==="proveedores"&&(
        <div>
          <div className="section" style={{marginBottom:12}}>
            <div className="section-header"><h3>¿Qué pesa más al recomendar?</h3></div>
            <div style={{padding:"4px 16px 14px",display:"flex",gap:14,flexWrap:"wrap",alignItems:"center",fontSize:12}}>
              {[["precio","Precio"],["vida","Vida útil (fechas largas)"],["calidad","Calidad (mermas y devoluciones)"]].map(([k,l])=>(
                <label key={k} style={{display:"flex",gap:6,alignItems:"center"}}>{l}<input type="number" min="0" max="100" value={pesos[k]} onChange={e=>setPeso(k,e.target.value)} style={{width:64}}/>%</label>
              ))}
            </div>
            <div style={{padding:"0 16px 12px",fontSize:11,color:"var(--muted)"}}>Puntaje de 0 a 100 dentro de cada producto: precio = el más barato obtiene el máximo; vida útil = días promedio entre el ingreso y el vencimiento; calidad = 100% menos el porcentaje de unidades dadas de baja por merma o devolución. Se necesitan al menos 2 proveedores del mismo producto para comparar.</div>
          </div>
          {general.length>0&&(
            <div className="section" style={{marginBottom:12}}>
              <div className="section-header"><h3>Ranking general de proveedores</h3></div>
              <div className="table-wrap"><table>
                <thead><tr><th>#</th><th>Proveedor</th><th>Productos comparados</th><th>Compras (uds)</th><th>Merma / dev.</th><th>Puntaje</th></tr></thead>
                <tbody>{general.map((r,i)=>(
                  <tr key={r.proveedor}><td>{i+1}</td><td><strong>{r.proveedor}</strong>{i===0&&<span className="badge green" style={{marginLeft:6}}>Recomendado</span>}</td><td>{r.productos}</td><td>{r.comprado}</td><td>{r.mermaPct.toFixed(1)}%</td><td><strong>{r.puntaje.toFixed(0)}</strong></td></tr>
                ))}</tbody>
              </table></div>
            </div>
          )}
          <div className="filtro-bar">
            <span className="filtro-label">Producto:</span>
            <select value={prodSel} onChange={e=>setProdSel(e.target.value)}>
              <option value="todos">Todos los que tienen 2+ proveedores</option>
              {prov.map(P=><option key={P.productoId} value={P.productoId}>{P.producto} ({P.filas.length} prov.)</option>)}
            </select>
          </div>
          {provVista.length===0?<div className="section"><div style={{padding:20,textAlign:"center",color:"var(--muted)",fontSize:13}}>Todavía no hay productos comprados a 2 o más proveedores. Cuando ingreses lotes del mismo producto con distinto proveedor aparecerá la comparación aquí.</div></div>
          :provVista.map(P=>(
            <div key={P.productoId} className="section" style={{marginBottom:12}}>
              <div className="section-header"><h3>{P.producto}</h3></div>
              <div className="table-wrap"><table>
                <thead><tr><th>Proveedor</th><th>Compras</th><th>Último precio</th><th>Precio prom.</th><th>Vida útil</th><th>Merma / dev.</th><th>Puntaje</th></tr></thead>
                <tbody>{P.filas.map((f,i)=>(
                  <tr key={f.proveedor}>
                    <td><strong>{f.proveedor}</strong>{i===0&&P.filas.length>1&&<span className="badge green" style={{marginLeft:6}}>Recomendado</span>}</td>
                    <td>{f.comprado} uds</td><td>{f.ultPrecio!=null?fmt(f.ultPrecio):"—"}</td><td>{fmt(f.precioProm)}</td>
                    <td>{f.vida!=null?Math.round(f.vida)+" días":"—"}</td><td>{f.mermaPct.toFixed(1)}%</td><td><strong>{f.puntaje.toFixed(0)}</strong></td>
                  </tr>
                ))}</tbody>
              </table></div>
            </div>
          ))}
        </div>
      )}

      {modal&&<div className="modal-overlay"><div className="modal" style={{maxWidth:420}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>Baja de lote</h3><CloseBtn onClick={()=>setModal(null)}/></div>
        <div className="edit-banner"><strong>{prodDe(modal.lote.productoId)?.nombre}</strong> · {modal.lote.proveedorNombre} · quedan {modal.lote.cantidadActual}</div>
        <div className="form-group"><label>Tipo</label><select value={modal.tipo} onChange={e=>setModal({...modal,tipo:e.target.value})}><option value="merma">Merma (vencido, dañado, perdido)</option><option value="devolucion">Devolución al proveedor</option></select></div>
        <div className="form-row">
          <div className="form-group"><label>Cantidad</label><input type="number" min="1" max={modal.lote.cantidadActual} value={modal.cantidad} onChange={e=>setModal({...modal,cantidad:e.target.value})}/></div>
          <div className="form-group"><label>Motivo</label><select value={modal.motivo} onChange={e=>setModal({...modal,motivo:e.target.value})}>{["Vencido","Por vencer","Dañado","Mala calidad","Perdido","Otro"].map(m=><option key={m}>{m}</option>)}</select></div>
        </div>
        <div className="form-group"><label>Nota (opcional)</label><input value={modal.nota} onChange={e=>setModal({...modal,nota:e.target.value})}/></div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-primary" disabled={guardando||!(+modal.cantidad>0&&+modal.cantidad<=modal.lote.cantidadActual)} onClick={guardarMov}>{guardando?"Guardando...":"Registrar baja"}</button></div>
      </div></div>}
    </div>
  );
}

// ─── DEPÓSITO POS: cuánto debe depositar el proveedor del POS (tarjeta y QR, menos comisión) ─────
function DepositoPOS({data,save,del,sesionUsuario=null,dataAll=null}){
  const hoy=ahoraLocal().fecha;
  const [dlg,setDlg]=useState(null); // {fecha,esperado,monto,fechaRec,comentario}
  const [soloPend,setSoloPend]=useState(false);
  const [verUlt,setVerUlt]=useState(false);
  const [nb,setNb]=useState({}); // por fecha de venta: lo que dice el reporte de Niubiz que depositó
  const hace7=(()=>{const d=new Date(hoy+"T12:00:00");d.setDate(d.getDate()-6);return d.toISOString().slice(0,10);})();
  const [desde,setDesde]=useState(hace7);
  const [hasta,setHasta]=useState(hoy);
  const [maqF,setMaqF]=useState("todas");
  const [trans,setTrans]=useState([]);
  const [cargando,setCargando]=useState(false);
  const [error,setError]=useState("");
  const maqsPOS=(data.maquinas||[]).filter(m=>m.conPos);
  useEffect(()=>{let vivo=true;setCargando(true);setError("");
    cargarPagosAtento(desde,hasta).then(r=>{if(vivo){setTrans(r);setCargando(false);}}).catch(e=>{if(vivo){setError(e.message||"No se pudieron cargar las ventas");setTrans([]);setCargando(false);}});
    return()=>{vivo=false;};},[desde,hasta,(data.ventasAtento||[]).length]);
  useEffect(()=>{let vivo=true;
    (async()=>{try{
      let todo=[];
      for(let d=0;;d+=1000){
        const {data:rows,error:er}=await supabase.from("niubiz_operaciones").select("fecha,depositado,importe,comercio").eq("es_cargo",false).gte("fecha",desde).lte("fecha",hasta).order("id",{ascending:true}).range(d,d+999);
        if(er)throw er;todo=todo.concat(rows||[]);if(!rows||rows.length<1000)break;
      }
      const zc=zonaDeComercio(dataAll||data);const zA=data.zonaActual?data.zonaActual.nombre:null;
      const m={};todo.forEach(r=>{if(zA&&zc(r.comercio)!==zA)return;const x=(m[r.fecha]=m[r.fecha]||{dep:0,imp:0,n:0});x.dep+=+r.depositado||0;x.imp+=+r.importe||0;x.n++;});
      if(vivo)setNb(m);
    }catch(_){if(vivo)setNb({});}})();
    return()=>{vivo=false;};},[desde,hasta,(data.niubizReportes||[]).length,(data.zonaActual?data.zonaActual.nombre:""),((dataAll||data).ventasAtento||[]).length]);
  const tarPrincDep=leerTarifaPOS();
  const sel=trans.filter(t=>esPagoElectronico(t.pago)&&maqsPOS.some(m=>m.id===t.maquinaId)&&(maqF==="todas"||t.maquinaId===maqF));
  const esQR=(t)=>/qr|yape|plin/i.test(t.pago+" "+t.tecnologia);
  const dias={};
  sel.forEach(t=>{
    const d=(dias[t.fecha]=dias[t.fecha]||{fecha:t.fecha,tarjeta:0,qr:0,n:0,comision:0});
    if(esQR(t))d.qr+=t.valor;else d.tarjeta+=t.valor;
    d.n++;d.comision+=comisionOp(t.valor,tarifaPOS(maqsPOS.find(m=>m.id===t.maquinaId)));
  });
  const filas=Object.values(dias).sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(d=>({...d,bruto:d.tarjeta+d.qr,neto:d.tarjeta+d.qr-d.comision}));
  const tot=filas.reduce((a,d)=>({tarjeta:a.tarjeta+d.tarjeta,qr:a.qr+d.qr,bruto:a.bruto+d.bruto,comision:a.comision+d.comision,neto:a.neto+d.neto,n:a.n+d.n}),{tarjeta:0,qr:0,bruto:0,comision:0,neto:0,n:0});
  const porMaq=maqsPOS.filter(m=>maqF==="todas"||m.id===maqF).map(m=>{
    const ts=sel.filter(t=>t.maquinaId===m.id);const b=ts.reduce((s,t)=>s+t.valor,0);const c=ts.reduce((s2,t)=>s2+comisionOp(t.valor,tarifaPOS(m)),0);
    return{m,n:ts.length,bruto:b,comision:c,neto:b-c};
  });
  const efectivo=trans.filter(t=>!esPagoElectronico(t.pago)&&(maqF==="todas"||t.maquinaId===maqF)).reduce((s,t)=>s+t.valor,0);
  const csv=()=>{
    const l=["Fecha,Operaciones,Tarjeta,QR,Total electronico,Comision,Neto a depositar",...[...filas].reverse().map(d=>[d.fecha,d.n,d.tarjeta.toFixed(2),d.qr.toFixed(2),d.bruto.toFixed(2),d.comision.toFixed(2),d.neto.toFixed(2)].join(","))];
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+l.join("\n")],{type:"text/csv"}));a.download="deposito_pos_"+desde+"_"+hasta+".csv";a.click();
  };
  const fm=(n)=>"S/ "+(+n||0).toFixed(2);
  // ── Control de depósitos: lo recibido en el banco por cada fecha de venta
  const recibidos=data.depositosPos||[];
  const recDe=(f)=>recibidos.filter(r=>r.fecha===f).reduce((a,r)=>a+(+r.monto||0),0);
  const filasC=filas.map(d=>{const rec=recDe(d.fecha);const pend=Math.max(0,Math.round((d.neto-rec)*100)/100);return{...d,rec,pend,estado:pend<=0.01?"completo":rec>0?"parcial":"pendiente"};});
  const totRec=filasC.reduce((a,d)=>a+Math.min(d.rec,d.neto),0);
  const totPend=filasC.reduce((a,d)=>a+d.pend,0);
  const nPend=filasC.filter(d=>d.estado!=="completo").length;
  const verFilas=soloPend?filasC.filter(d=>d.estado!=="completo"):filasC;
  const abrirDlg=(d)=>setDlg({fecha:d.fecha,esperado:d.neto,rec:d.rec,pend:d.pend,monto:d.pend.toFixed(2),fechaRec:hoy,comentario:""});
  const guardarDep=async(completo)=>{
    const monto=completo?dlg.pend:+dlg.monto;
    if(!(monto>0)){alert("Pon el monto que llegó.");return;}
    if(monto>dlg.pend+0.01&&!window.confirm("El monto ("+fm(monto)+") es mayor que lo pendiente ("+fm(dlg.pend)+"). ¿Registrarlo igual?"))return;
    const id=uid();
    await save("depositosPos",id,{id,fecha:dlg.fecha,monto:Math.round(monto*100)/100,fechaRecibido:dlg.fechaRec||hoy,comentario:(dlg.comentario||"").trim()+(completo&&!dlg.comentario?"Llegó completo":""),usuarioNombre:sesionUsuario?.nombre||""});
    notificar(completo||monto>=dlg.pend-0.01?"Depósito confirmado":"Depósito parcial registrado: quedan "+fm(Math.max(0,dlg.pend-monto))+" pendientes");
    setDlg(null);
  };
  return(
    <div>
      {dlg&&<div className="modal-overlay"><div className="modal" style={{maxWidth:460}}>
        <ModalHeader titulo={"Depósito de las ventas del "+fechaDMY(dlg.fecha)} onClose={()=>setDlg(null)}/>
        <div style={{fontSize:13,lineHeight:1.7,marginBottom:10}}>
          Debía llegar: <strong>{fm(dlg.esperado)}</strong> · Ya registrado: <strong>{fm(dlg.rec)}</strong> · Pendiente: <strong style={{color:"var(--amber)"}}>{fm(dlg.pend)}</strong>
        </div>
        {nb[dlg.fecha]&&<div style={{fontSize:12,marginBottom:10,padding:"8px 10px",background:"rgba(59,130,246,.08)",borderRadius:8}}>Según el reporte de Niubiz, depositaron <strong>{fm(nb[dlg.fecha].dep)}</strong> por esas ventas. <button className="btn btn-secondary btn-sm" style={{marginLeft:6}} onClick={()=>setDlg({...dlg,monto:Math.max(0,Math.min(dlg.pend,nb[dlg.fecha].dep-dlg.rec)).toFixed(2)})}>Usar este monto</button></div>}
        <div className="form-row">
          <div className="form-group"><label>Monto que llegó (S/)</label><input type="number" step="0.01" min="0" value={dlg.monto} onChange={e=>setDlg({...dlg,monto:e.target.value})}/></div>
          <div className="form-group"><label>Fecha en que llegó</label><input type="date" value={dlg.fechaRec} max={hoy} onChange={e=>setDlg({...dlg,fechaRec:e.target.value})}/></div>
        </div>
        <div className="form-group"><label>Comentario</label><input value={dlg.comentario} onChange={e=>setDlg({...dlg,comentario:e.target.value})} placeholder="Ej.: faltó una operación, llegó con retraso…"/></div>
        {+dlg.monto>0&&+dlg.monto<dlg.pend-0.01&&<div style={{fontSize:12,color:"var(--amber)",marginBottom:8}}>Quedarán pendientes <strong>{fm(dlg.pend-(+dlg.monto))}</strong>.</div>}
        {recibidos.filter(r=>r.fecha===dlg.fecha).length>0&&<div style={{fontSize:11,color:"var(--muted)",marginBottom:10}}>
          <div style={{fontWeight:700,marginBottom:4}}>Depósitos ya registrados</div>
          {recibidos.filter(r=>r.fecha===dlg.fecha).map(r=><div key={r.id} style={{display:"flex",justifyContent:"space-between",gap:8,padding:"3px 0"}}><span>{fechaDMY(r.fechaRecibido)} · {fm(r.monto)}{r.comentario?" · "+r.comentario:""}{r.usuarioNombre?" · "+r.usuarioNombre:""}</span><button className="btn btn-danger btn-sm" onClick={()=>{if(window.confirm("¿Quitar este registro?")){del("depositosPos",r.id);setDlg(null);}}}><Icon name="trash" size={11}/></button></div>)}
        </div>}
        <div style={{display:"flex",gap:8,justifyContent:"flex-end",flexWrap:"wrap"}}>
          <button className="btn btn-secondary" onClick={()=>setDlg(null)}>Cancelar</button>
          <button className="btn btn-secondary" onClick={()=>guardarDep(false)}>Guardar monto recibido</button>
          {dlg.pend>0.01&&<button className="btn btn-primary" onClick={()=>guardarDep(true)}>✓ Llegó completo ({fm(dlg.pend)})</button>}
        </div>
      </div></div>}
      {maqsPOS.length===0&&<div className="alert-box">Ninguna máquina está marcada "Con POS". Edita la máquina en Operaciones → Máquinas y define la comisión.</div>}
      <div className="filtro-bar" style={{flexWrap:"wrap",gap:8}}>
        <span className="filtro-label">Del</span><input type="date" value={desde} max={hasta} onChange={e=>setDesde(e.target.value)}/>
        <span className="filtro-label">al</span><input type="date" value={hasta} min={desde} onChange={e=>setHasta(e.target.value)}/>
        <select value={maqF} onChange={e=>setMaqF(e.target.value)}><option value="todas">Todas las máquinas con POS</option>{maqsPOS.map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}</select>
        <button className="btn btn-secondary btn-sm" onClick={csv} disabled={!filas.length}>⬇ Excel (CSV)</button>
        <button className={"btn btn-sm "+(verUlt?"btn-primary":"btn-secondary")} onClick={()=>setVerUlt(!verUlt)}>🕒 Últimos reportes subidos</button>
      </div>
      {verUlt&&(()=>{
        const ult={};
        (data.ventasAtento||[]).forEach(v=>{const c=String(v.createdAt||"");const o=ult[v.maquinaId]||(ult[v.maquinaId]={carga:"",hasta:""});if(c>o.carga)o.carga=c;const h=String(v.hasta||v.fecha||"");if(h>o.hasta)o.hasta=h;});
        const lista=(data.maquinas||[]).filter(m=>m.conPos||ult[m.id]).slice().sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre),"es",{numeric:true}));
        const ultNiu=[...(data.niubizReportes||[])].sort((x,y)=>String(y.creadoEn||"").localeCompare(String(x.creadoEn||"")))[0];
        return(<div className="section" style={{marginBottom:12}}>
          <div className="section-header"><h3>Últimos reportes de Atento subidos, por máquina</h3>{ultNiu&&<span style={{fontSize:11,color:"var(--muted)"}}>🏦 Último depósito Niubiz subido: <strong style={{color:"var(--text)"}}>{ultNiu.creadoEn?fechaHoraLima(ultNiu.creadoEn):fechaDMY(ultNiu.fechaSubida)}</strong> (cubre hasta el {fechaDMY(ultNiu.hasta)})</span>}</div>
          <div className="table-wrap"><table>
            <thead><tr><th>Máquina</th><th>Última vez que se subió</th><th>Ventas hasta</th><th>Sin subir</th></tr></thead>
            <tbody>{lista.map(m=>{const u=ult[m.id];const hf=u?String(u.hasta).slice(0,10):"";const d=hf?diasEntre(hf,hoy):null;
              return(<tr key={m.id}><td><strong>{String(m.nombre).trim()}</strong></td>
                <td>{u&&u.carga?fechaHoraLima(u.carga):<span style={{color:"var(--red)"}}>Nunca se subió</span>}</td>
                <td>{u&&u.hasta?fechaDMY(hf)+(String(u.hasta).length>10?" "+String(u.hasta).slice(11,16):""):"—"}</td>
                <td>{d==null?"—":<span className={"badge "+(d<=1?"green":d<=3?"amber":"red")}>{d<=0?"Al día":d+" día(s)"}</span>}</td></tr>);})}</tbody>
          </table></div>
        </div>);})()}
      {error&&<div className="alert-box">{error}</div>}
      <div className="cards">
        {[["Ventas tarjeta + QR",fm(tot.bruto),"amber",tot.n+" operaciones"],["Comisión POS",fm(tot.comision),"red","descontada"],["Debe depositar el POS",fm(tot.neto),"green","neto del período"],["Efectivo (no va al POS)",fm(efectivo),"blue","sin comisión"],["Ya recibido",fm(totRec),"green","confirmado en tu cuenta"],["Pendiente de recibir",fm(totPend),totPend>0.01?"amber":"green",nPend+" día(s) por confirmar"]].map(([l,v,c,sb])=>(
          <div key={l} className="card"><div className="card-label">{l}</div><div className={`card-value ${c}`}>{v}</div><div className="card-sub">{sb}</div></div>
        ))}
      </div>
      <div className="section" style={{marginBottom:12}}>
        <div className="section-header"><h3>Depósito diario esperado</h3>{cargando&&<span style={{fontSize:11,color:"var(--muted)"}}>⏳ Cargando...</span>}<label style={{fontSize:12,display:"flex",gap:6,alignItems:"center"}}><input type="checkbox" checked={soloPend} onChange={e=>setSoloPend(e.target.checked)}/> Solo pendientes</label></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Fecha</th><th>Operaciones</th><th>Tarjeta</th><th>QR</th><th>Total</th><th>Comisión</th><th>A depositar</th><th title="Lo que dice el reporte de Niubiz que depositó">Según Niubiz</th><th>Recibido</th><th>Pendiente</th><th>Estado</th></tr></thead>
          <tbody>
            {filas.length===0?<tr><td colSpan={11} style={{textAlign:"center",color:"var(--muted)",padding:20}}>{soloPend?"No hay depósitos pendientes 🎉":"Sin ventas con tarjeta o QR en el período"}</td></tr>
            :verFilas.map(d=>(<tr key={d.fecha}><td>{d.fecha}</td><td>{d.n}</td><td>{fm(d.tarjeta)}</td><td>{fm(d.qr)}</td><td>{fm(d.bruto)}</td><td style={{color:"var(--red)"}}>-{fm(d.comision)}</td><td><strong style={{color:"var(--green)"}}>{fm(d.neto)}</strong></td><td>{(()=>{const x=nb[d.fecha];if(!x)return <span style={{color:"var(--muted)"}} title="Sube el reporte de Niubiz de esas fechas">—</span>;const df=Math.round((x.dep-d.neto)*100)/100;return <span title={"Niubiz: "+x.n+" operaciones, importe "+fm(x.imp)}>{fm(x.dep)} <span style={{fontSize:10,fontWeight:700,color:Math.abs(df)<=1?"var(--green)":"var(--red)"}}>{Math.abs(df)<=1?"✓":(df>0?"+":"")+fm(df)}</span></span>;})()}</td><td>{d.rec>0?fm(d.rec):"—"}</td><td style={{color:d.pend>0.01?"var(--amber)":"var(--muted)",fontWeight:d.pend>0.01?700:400}}>{d.pend>0.01?fm(d.pend):"—"}</td><td style={{whiteSpace:"nowrap"}}>{d.estado==="completo"?<span className="badge green" style={{cursor:"pointer"}} onClick={()=>abrirDlg(d)} title="Ver o corregir los registros">✓ Completo</span>:<button className="btn btn-primary btn-sm" onClick={()=>abrirDlg(d)}>{d.estado==="parcial"?"Parcial · registrar resto":"☐ Confirmar"}</button>}</td></tr>))}
            {filas.length>0&&<tr style={{fontWeight:800}}><td>Total</td><td>{tot.n}</td><td>{fm(tot.tarjeta)}</td><td>{fm(tot.qr)}</td><td>{fm(tot.bruto)}</td><td style={{color:"var(--red)"}}>-{fm(tot.comision)}</td><td style={{color:"var(--green)"}}>{fm(tot.neto)}</td><td></td><td>{fm(totRec)}</td><td style={{color:totPend>0.01?"var(--amber)":"var(--muted)"}}>{totPend>0.01?fm(totPend):"—"}</td><td></td></tr>}
          </tbody>
        </table></div>
      </div>
      <div className="section">
        <div className="section-header"><h3>Por máquina</h3></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Máquina</th><th>Comisión %</th><th>Operaciones</th><th>Total</th><th>Comisión</th><th>A depositar</th></tr></thead>
          <tbody>{porMaq.map(r=>(<tr key={r.m.id}><td><strong title={r.m.ubicacion?"📍 "+r.m.ubicacion:""} style={{cursor:"help",textDecoration:"underline dotted",textUnderlineOffset:3}}>{r.m.nombre}</strong></td><td>{tarifaPOS(r.m).tasa}% + S/ {tarifaPOS(r.m).fijo.toFixed(2)}</td><td>{r.n}</td><td>{fm(r.bruto)}</td><td style={{color:"var(--red)"}}>-{fm(r.comision)}</td><td><strong>{fm(r.neto)}</strong></td></tr>))}</tbody>
        </table></div>
      </div>
      <div style={{fontSize:11,color:"var(--muted)",marginTop:10}}>Se calcula con las ventas aceptadas importadas de Atento, por fecha de venta. Tarjeta y QR/Yape pagan comisión; efectivo no. Si el POS deposita en otro día, compara por fecha de venta.</div>
    </div>
  );
}

// ─── RENTABILIDAD ────────────────────────────────────────────────────────────────
// ─── Calificación de rentabilidad por máquina ───
// Se combina utilidad mínima (S/ al mes) y margen sobre ventas (%). Los umbrales se editan en la pantalla.
const UMBRALES_RENT_DEF={minimo:500,rent:20,muy:40};
function leerUmbralesRent(){try{const j=JSON.parse(localStorage.getItem("gamatic_umbrales_rent2")||"null");if(j&&j.minimo>=0&&j.rent>=0&&j.muy>=0)return j;}catch(e){}return UMBRALES_RENT_DEF;}
function calificarRentabilidad(util,ing,u,minimoEf,diasConVentas){
  const margen=ing>0?util/ing*100:0;
  let nivel,etiqueta,css,badge;
  if(ing<=0){nivel="sin";etiqueta="Sin ventas en el mes";css="neutral";badge="amber";}
  else if(util<0){nivel="neg";etiqueta="❌ No rentable — pierde dinero; revisa alquiler, gastos o costos";css="negative";badge="red";}
  else if(util<minimoEf||margen<u.rent){nivel="poco";etiqueta="🟠 Poco rentable — gana, pero "+(util<minimoEf?"menos que tu utilidad mínima ("+fmt(minimoEf)+")":"con margen menor a "+u.rent+"%");css="neutral";badge="amber";}
  else if(margen>=u.muy){nivel="muy";etiqueta="🌟 Muy rentable — margen de "+margen.toFixed(1)+"% y utilidad sobre el mínimo";css="positive";badge="green";}
  else{nivel="ok";etiqueta="✅ Rentable — cumple la utilidad mínima y el margen";css="positive";badge="green";}
  return{nivel,etiqueta,css,badge,margen,pocosDatos:ing>0&&diasConVentas<7};
}
// created_at de la base viene en UTC y sin zona: se muestra en hora de Lima
const fechaHoraLima=(iso)=>{
  if(!iso)return"";
  let t=String(iso).replace(" ","T");
  if(!/(Z|[+-]\d\d(:?\d\d)?)$/i.test(t))t+="Z";
  t=t.replace(/([+-]\d\d)$/,"$1:00");
  const d=new Date(t);if(isNaN(d.getTime()))return"";
  const p=new Intl.DateTimeFormat("es-PE",{timeZone:"America/Lima",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(d).reduce((o,x)=>{o[x.type]=x.value;return o;},{});
  return p.day+"/"+p.month+"/"+p.year+" "+p.hour+":"+p.minute;
};
function Rentabilidad({data,maqsFiltro=null,recargar=null}){
  const [mes,setMes]=useState(mesActual());
  const [umbrales,setUmbrales]=useState(leerUmbralesRent);
  const [ordenRent,setOrdenRent]=useState("ranking");
  const [filtroRent,setFiltroRent]=useState("todas");
  const cambiarUmbral=(k2,v)=>{const n={...umbrales,[k2]:v===""?"":+v};setUmbrales(n);try{if(n.minimo!==""&&n.rent!==""&&n.muy!=="")localStorage.setItem("gamatic_umbrales_rent2",JSON.stringify(n));}catch(e){}};
  const uOk={minimo:+umbrales.minimo||0,rent:+umbrales.rent||0,muy:+umbrales.muy||0};
  // Si el mes aún no termina, la utilidad mínima se prorratea por los días transcurridos
  const [yR,mR]=mes.split("-").map(Number);const diasMes=new Date(yR,mR,0).getDate();
  const hoyR=ahoraLocal().fecha;
  const factorMes=mes===hoyR.slice(0,7)?Math.max(1,+hoyR.slice(8,10))/diasMes:1;
  const minimoEf=uOk.minimo*factorMes;
  const maqActivas=data.maquinas.filter(m=>m.activa);
  const ventasReales=data.ventas.filter(v=>v.fecha?.startsWith(mes)&&maqActivas.find(m=>m.id===v.maquinaId));
  // Máquinas SIN POS (solo efectivo): el ingreso se estima con lo cobrado en Cobranzas. Con POS se usan las ventas de Atento.
  const ventasCob=(data.cobranzas||[]).filter(c=>c.fecha?.startsWith(mes)&&(+c.monto||0)>0&&maqActivas.find(m=>m.id===c.maquinaId&&!m.conPos))
    .map(c=>({id:"cob-"+c.id,fecha:c.fecha,maquinaId:c.maquinaId,productoId:null,cantidad:0,ingreso:+c.monto||0,origen:"cobranza"}));
  const ventasMes=[...ventasReales,...ventasCob];
  const estimadaCob=new Set(ventasCob.map(v=>v.maquinaId));
  const gastosMes=data.gastos.filter(g=>gastoOperativo(g)&&g.fecha?.startsWith(mes));
  const devMesR=(data.devolucionesClientes||[]).filter(d=>d.fecha?.startsWith(mes));
  const rg=ratioGlobalCosto(data);
  const [movRep,setMovRep]=useState([]);
  useEffect(()=>{(async()=>{const [y,m]=mes.split("-").map(Number);const fin=mes+"-"+String(new Date(y,m,0).getDate()).padStart(2,"0");
    const {data:r}=await supabase.from("repuestos_movimientos").select("*").eq("tipo","salida").gte("fecha",mes+"-01").lte("fecha",fin);setMovRep(toCamel(r||[]));})().catch(()=>setMovRep([]));},[mes,data.repuestos]);
  const [iniR,finR]=rangoDeMes(mes);
  const comPOS=useComisionesPOS(data,iniR,finR);
  // Utilidad, margen y calificación de cada máquina (sirve para ordenar y filtrar)
  const baseRent=maqActivas.map(m=>{
    const vm=ventasMes.filter(v=>v.maquinaId===m.id);
    const ing=vm.reduce((s,v)=>s+(v.ingreso||0),0);
    const gm=gastosMes.filter(g=>g.maquinaId===m.id).reduce((s,g)=>s+(g.monto||0),0);
    const rp=movRep.filter(r=>r.maquinaId===m.id).reduce((s,r)=>s+(r.cantidad||0)*(r.costoUnitario||0),0);
    const dvm=devMesR.filter(d=>d.maquinaId===m.id).reduce((t,d)=>t+(d.monto||0),0);
    const u=ing-costoDeVentas(data,vm,m).costo-(m.alquiler||0)-gm-rp-dvm-(comPOS[m.id]?.comision||0)-(comPOS[m.id]?.mensual||0);
    const nivel=calificarRentabilidad(u,ing,uOk,minimoEf,new Set(vm.map(v=>v.fecha)).size).nivel;
    return{m,u,mg:ing>0?u/ing:-Infinity,nivel};
  });
  // Último reporte de Atento subido por máquina (hora de carga) y hasta qué día llegan sus ventas
  const ultCarga={};
  (data.ventasAtento||[]).forEach(v=>{const c=v.createdAt||"";if(!c)return;const o=ultCarga[v.maquinaId]||(ultCarga[v.maquinaId]={carga:"",hasta:""});if(String(c)>o.carga)o.carga=String(c);const hf=String(v.hasta||v.fecha||"").slice(0,10);if(hf&&hf>o.hasta)o.hasta=hf;});
  const cargaGlobal=Object.values(ultCarga).reduce((m2,o)=>o.carga>m2?o.carga:m2,"");
  const ultNiu=[...(data.niubizReportes||[])].sort((x,y)=>String(y.creadoEn||"").localeCompare(String(x.creadoEn||"")))[0];
  const niuTxt=ultNiu?(ultNiu.fechaSubida&&ultNiu.horaSubida?fechaDMY(ultNiu.fechaSubida)+" "+ultNiu.horaSubida:fechaHoraLima(ultNiu.creadoEn)):"";
  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      <div style={{fontSize:12,color:"var(--muted)",display:"flex",gap:16,flexWrap:"wrap",margin:"-2px 0 12px"}}>
        <span>🕒 Última actualización de ventas (Atento): <strong style={{color:"var(--text)"}}>{cargaGlobal?fechaHoraLima(cargaGlobal):"sin reportes"}</strong></span>
        <span>🏦 Último depósito Niubiz subido: <strong style={{color:"var(--text)"}}>{niuTxt||"sin reportes"}</strong></span>
      </div>
      <AvisoCostosAtento data={data} maqIds={maqActivas.map(m=>m.id)} recargar={recargar}/>
      <details style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:12,padding:"12px 16px",marginBottom:14,fontSize:12}}>
        <summary style={{cursor:"pointer",fontWeight:700,fontSize:13}}>ℹ️ ¿Cómo se calcula la rentabilidad?</summary>
        <div style={{marginTop:10,lineHeight:1.7,color:"var(--muted)"}}>
          <div><strong style={{color:"var(--text)"}}>Utilidad</strong> = Ingresos − Costo del producto − Alquiler − Gastos extras − Repuestos − Devoluciones a clientes − Comisión POS (solo tarjeta y QR; el efectivo no paga comisión).</div>
          <div><strong style={{color:"var(--text)"}}>Margen sobre venta</strong> = Utilidad ÷ Ingresos × 100. <strong style={{color:"var(--text)"}}>Ganancia sobre costos</strong> = Utilidad ÷ (Ingresos − Utilidad) × 100, es decir, cuánto ganas por cada sol que gastas (es la forma en que pones tu 40 % a los productos). La utilidad en soles es la misma en los dos casos y ya descuenta el POS.</div>
          <div><strong style={{color:"var(--text)"}}>Máquinas solo efectivo</strong>: si una máquina no tiene POS, su ingreso se toma de lo cobrado en Cobranzas (con POS se usan las ventas de Atento) y el costo se estima con su % de ganancia.</div>
          <div><strong style={{color:"var(--text)"}}>Costo del producto</strong>: real cuando la venta tiene producto (por la foto de la máquina); si no, se estima con el % de ganancia de la máquina.</div>
          <div><strong style={{color:"var(--text)"}}>Recuperación de la inversión</strong> (si registras el costo de la máquina en Máquinas): Inversión ÷ utilidad mensual = meses para recuperarla. En el mes en curso se usa una proyección al mes completo.</div>
          <div style={{marginTop:8,color:"var(--text)",fontWeight:600}}>Cómo se califica cada máquina:</div>
          <div>❌ <strong>No rentable</strong>: la utilidad es negativa.</div>
          <div>🟠 <strong>Poco rentable</strong>: gana, pero menos que la utilidad mínima o con margen menor a {uOk.rent}%.</div>
          <div>✅ <strong>Rentable</strong>: cumple la utilidad mínima y un margen de {uOk.rent}% o más.</div>
          <div>🌟 <strong>Muy rentable</strong>: cumple la utilidad mínima y un margen de {uOk.muy}% o más.</div>
          <div style={{display:"flex",gap:12,flexWrap:"wrap",margin:"10px 0 4px",alignItems:"flex-end"}}>
            {[["minimo","Utilidad mínima al mes (S/)"],["rent","Margen para «Rentable» (%)"],["muy","Margen para «Muy rentable» (%)"]].map(([k3,l])=>(
              <label key={k3} style={{display:"flex",flexDirection:"column",gap:3,fontSize:11,color:"var(--muted)"}}>{l}
                <input type="number" min="0" value={umbrales[k3]} onChange={e=>cambiarUmbral(k3,e.target.value)} style={{width:150,padding:"6px 8px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:13}}/>
              </label>
            ))}
          </div>
          <div style={{fontSize:11}}>Estos umbrales se guardan en este navegador.{factorMes<1&&<> Como el mes aún no termina, la utilidad mínima se ajusta a los días transcurridos: <strong>{fmt(minimoEf)}</strong> en lugar de {fmt(uOk.minimo)}.</>} Si una máquina tiene menos de 7 días con ventas se avisa «pocos datos».</div>
        </div>
      </details>
      {maqsFiltro&&maqsFiltro.length>0&&<div style={{background:"rgba(16,185,129,.08)",border:"1px solid rgba(16,185,129,.25)",borderRadius:10,padding:"9px 14px",marginBottom:12,fontSize:12,color:"var(--green)"}}>
        📅 Solo mostrando tus <strong>{maqsFiltro.length} máquina(s) asignadas hoy</strong>.
      </div>}
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12,fontSize:12,color:"var(--muted)"}}>
        Ordenar por:
        {[["ranking","Ranking (recomendado)"],["util","Utilidad (S/)"],["margen","Margen (%)"]].map(([k,l])=>(
          <button key={k} className={`btn btn-sm ${ordenRent===k?"btn-primary":"btn-secondary"}`} onClick={()=>setOrdenRent(k)}>{l}</button>
        ))}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap",marginBottom:14,fontSize:12,color:"var(--muted)"}}>
        Mostrar:
        {[["todas","Todas"],["muy","🌟 Muy rentables"],["ok","✅ Rentables"],["poco","🟠 Poco rentables"],["neg","❌ No rentables"],...(baseRent.some(x=>x.nivel==="sin")?[["sin","Sin ventas"]]:[])].map(([k,l])=>(
          <button key={k} className={`btn btn-sm ${filtroRent===k?"btn-primary":"btn-secondary"}`} onClick={()=>setFiltroRent(k)}>{l} ({k==="todas"?baseRent.length:baseRent.filter(x=>x.nivel===k).length})</button>
        ))}
      </div>
      {baseRent.length>0&&baseRent.filter(x=>filtroRent==="todas"||x.nivel===filtroRent).length===0&&<div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Ninguna máquina en esta categoría este mes.</div>}
      {baseRent.filter(x=>filtroRent==="todas"||x.nivel===filtroRent).sort((a,b)=>{
        if(ordenRent==="margen"){const ka=isFinite(a.mg)?Math.round(a.mg*100):-1e9,kb=isFinite(b.mg)?Math.round(b.mg*100):-1e9;return (kb-ka)||(b.u-a.u);}
        if(ordenRent==="ranking"){const R={muy:0,ok:1,poco:2,neg:3,sin:4};return (R[a.nivel]-R[b.nivel])||(b.u-a.u);}
        return b.u-a.u;
      }).map(({m},posicion)=>{
        const vm=ventasMes.filter(v=>v.maquinaId===m.id);
        const ing=vm.reduce((s,v)=>s+(v.ingreso||0),0);
        const ce=costoDeVentas(data,vm,m);const cost=ce.costo;
        const gm=gastosMes.filter(g=>g.maquinaId===m.id).reduce((s,g)=>s+(g.monto||0),0);
        const rep=movRep.filter(r=>r.maquinaId===m.id).reduce((s,r)=>s+(r.cantidad||0)*(r.costoUnitario||0),0);
        const com=comPOS[m.id]?.comision||0;
        const mens=comPOS[m.id]?.mensual||0;
        const dv=devMesR.filter(d=>d.maquinaId===m.id).reduce((t,d)=>t+(d.monto||0),0);
        const util=ing-cost-(m.alquiler||0)-gm-rep-dv-com-mens;
        const diasVentas=new Set(vm.map(v=>v.fecha)).size;
        const cal=calificarRentabilidad(util,ing,uOk,minimoEf,diasVentas);
        const roi=cal.margen.toFixed(1);
        const inv=inversionTotal(m);
        const utilMes=factorMes<1?((ing-cost-com)/factorMes)-(m.alquiler||0)-(gm+rep+dv)/factorMes:util;
        const mesesRec=inv>0&&utilMes>0?inv/utilMes:null;
        const tipo=cal.css==="positive"?"positive":cal.css==="negative"?"negative":"neutral";
        return(
          <div key={m.id} className={`profit-card profit-${tipo}`}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
              <div><div style={{fontWeight:700,fontSize:14}}><span style={{color:"var(--muted)",marginRight:6}}>#{posicion+1}</span>{m.nombre}</div><div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{m.ubicacion}</div>
                {(()=>{const uc=ultCarga[m.id];
                  if(uc)return <div style={{fontSize:10,marginTop:3,color:uc.hasta<sumarDias(hoyR,-2)?"var(--amber)":"var(--muted)"}} title="Hora en que se subió el último reporte de Atento de esta máquina">🕒 Última actualización: <strong>{fechaHoraLima(uc.carga)}</strong> · ventas hasta el {fechaDMY(uc.hasta)}</div>;
                  return <div style={{fontSize:10,marginTop:3,color:m.conPos===false?"var(--muted)":"var(--amber)"}}>{m.conPos===false?"🕒 Sin POS: se actualiza con Cobranzas":"⚠️ Sin reportes de Atento subidos"}</div>;})()}
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:4,alignItems:"flex-end"}}><span className={`badge ${cal.badge}`} title="Utilidad ÷ Ingresos">Margen sobre venta: {roi}%</span>{ing-util>0&&<span className="badge" style={{background:"rgba(0,0,0,.06)",color:"var(--muted)"}} title="Utilidad ÷ todo lo que cuesta (producto, POS, alquiler, gastos…)">Ganancia sobre costos: {(util/(ing-util)*100).toFixed(1)}%</span>}</div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:8,marginBottom:8}}>
              {[["Ingresos",fmt(ing),"var(--green)"],["Costo prod."+(ce.ingS>0?" (estimado)":""),fmt(cost),"var(--muted)",ce.ingS>0?"real "+fmt(ce.costoR)+" + estimado "+fmt(ce.costoE):""],["Alquiler",fmt(m.alquiler),"var(--red)"],["Gastos extras",fmt(gm),"var(--red)"],["Repuestos",fmt(rep),"var(--red)"],...(dv>0?[["Devoluciones a clientes",fmt(dv),"var(--red)"]]:[]),...(m.conPos?[["Comisión POS"+(ing>0?" ("+(com/Math.max(1,comPOS[m.id]?.bruto||1)*100).toFixed(1)+"% de lo cobrado con POS)":""),fmt(com),"var(--red)"],["Alquiler de POS y SIM",fmt(mens),"var(--red)"]]:[]),["Utilidad",fmt(util),util>=0?"var(--green)":"var(--red)"]].map(([l,v,c,sub])=>(
                <div key={l} style={{background:"rgba(0,0,0,.2)",padding:"7px 10px",borderRadius:8}}>
                  <div style={{fontSize:9,color:"var(--muted)",marginBottom:2,textTransform:"uppercase"}}>{l}</div>
                  <div style={{fontSize:13,fontWeight:700,color:c}}>{v}</div>
                  {sub&&<div style={{fontSize:9,color:"var(--muted)",marginTop:2}}>{sub}</div>}
                </div>
              ))}
            </div>
            {inv>0&&<div style={{padding:"7px 10px",background:"rgba(59,130,246,.08)",border:"1px solid rgba(59,130,246,.25)",borderRadius:8,fontSize:12,marginBottom:8}}>
              🏦 Inversión <strong>{fmt(inv)}</strong> · {mesesRec!=null
                ?<>se recupera en unos <strong>{mesesRec<10?mesesRec.toFixed(1):Math.round(mesesRec)} meses</strong>{mesesRec>=12&&<> (≈ {(mesesRec/12).toFixed(1)} años)</>} con la utilidad {factorMes<1?"proyectada del mes":"de este mes"} ({fmt(utilMes)})</>
                :<span style={{color:"var(--red)"}}>con la utilidad de este mes no se recupera</span>}
            </div>}
            {estimadaCob.has(m.id)&&<div style={{padding:"7px 10px",background:"rgba(16,185,129,.08)",border:"1px solid rgba(16,185,129,.3)",borderRadius:8,fontSize:11,color:"var(--green)",marginBottom:8}}>
              💵 Esta máquina no tiene POS: el ingreso ({fmt(ing)}) es lo <strong>cobrado en Cobranzas</strong> del mes y el costo del producto se estima con su % de ganancia. Es un estimado.
            </div>}
            {ce.ingS>0&&!estimadaCob.has(m.id)&&<div style={{padding:"7px 10px",background:"rgba(245,158,11,.1)",border:"1px solid rgba(245,158,11,.3)",borderRadius:8,fontSize:11,color:"var(--amber)",marginBottom:8}}>
              ⚠️ {(ce.pctEst*100).toFixed(0)}% de las ventas ({fmt(ce.ingS)}) no tiene planograma: su costo está <strong>estimado al {(ce.ratio*100).toFixed(0)}%</strong> de la venta ({ce.metodo}). Sube la foto de la máquina para tener el costo real.
            </div>}
            {!(+m.alquiler>0)&&<div style={{padding:"7px 10px",background:"rgba(100,116,139,.12)",borderRadius:8,fontSize:11,color:"var(--muted)",marginBottom:8}}>ℹ️ Esta máquina tiene alquiler S/ 0: revisa si falta registrarlo en Máquinas.</div>}
            <div style={{padding:"7px 10px",background:"rgba(0,0,0,.2)",borderRadius:8,fontSize:12}}>
              <strong>{cal.etiqueta}</strong>{cal.pocosDatos&&<span style={{color:"var(--muted)"}}> · pocos datos ({diasVentas} día{diasVentas>1?"s":""} con ventas)</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── GASTOS con edición ───────────────────────────────────────────────────────
const CAT_SALIDAS=["Proveedor (mercadería)","Combustible y transporte","Sueldos","Alquiler de locales","POS, SIM y telemetría","Servicios (luz, internet…)","Repuestos y mantenimiento","Impuestos y tributos","Comisiones y bancos","Otros"];
const CAT_NO_OP=new Set(["Proveedor (mercadería)","Sueldos","Alquiler de locales","POS, SIM y telemetría"]); // ya se cuentan por otro lado en Dashboard y Rentabilidad
const gastoOperativo=(g)=>!CAT_NO_OP.has(g.categoria);
const MEDIOS_SALIDA=["Efectivo","Transferencia","Yape","Plin","Tarjeta","Otro"];
function GastosAdicionales({data,save,del,sesionUsuario=null}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const EF={fecha:today(),categoria:CAT_SALIDAS[0],proveedorId:"",descripcion:"",monto:"",medio:"Efectivo",maquinaId:"",comentario:""};
  const [form,setForm]=useState(EF);
  const [mes,setMes]=useState(mesActual());
  const [catF,setCatF]=useState("todas");
  const [provF,setProvF]=useState("todos");
  const maqActivas=data.maquinas.filter(m=>m.activa);
  const prov=data.proveedores||[];
  const esProv=form.categoria===CAT_SALIDAS[0];
  const abrirNuevo=()=>{setForm(EF);setEditando(null);setModal(true);};
  const abrirEditar=(g)=>{setForm({fecha:g.fecha,categoria:g.categoria||"Otros",proveedorId:g.proveedorId||"",descripcion:g.descripcion||"",monto:String(g.monto),medio:g.medio||"Efectivo",maquinaId:g.maquinaId||"",comentario:g.comentario||""});setEditando(g);setModal(true);};
  const doSave=async()=>{
    const p=prov.find(x=>x.id===form.proveedorId);
    if(!(+form.monto>0)){alert("Pon el monto.");return;}
    if(!form.fecha){alert("Pon la fecha.");return;}
    if(esProv&&!p){alert("Elige el proveedor al que le pagaste.");return;}
    if(!esProv&&!form.descripcion.trim()){alert("Pon una descripción (por ejemplo: gasolina de la ruta).");return;}
    const fila={descripcion:esProv?(form.descripcion.trim()||"Pago a "+p.nombre):form.descripcion.trim(),maquinaId:(esProv||!form.maquinaId)?null:form.maquinaId,monto:Math.round(+form.monto*100)/100,fecha:form.fecha,categoria:form.categoria,proveedorId:esProv?p.id:null,proveedorNombre:esProv?p.nombre:null,medio:form.medio,comentario:form.comentario.trim(),usuarioNombre:editando?(editando.usuarioNombre||sesionUsuario?.nombre||""):(sesionUsuario?.nombre||"")};
    if(editando)await save("gastos",editando.id,{...editando,...fila});
    else{const id=uid();await save("gastos",id,{id,...fila});}
    setModal(false);setForm(EF);setEditando(null);
  };
  const delMes=data.gastos.filter(g=>g.fecha?.startsWith(mes));
  const lista=delMes.filter(g=>(catF==="todas"||(g.categoria||"Otros")===catF)&&(provF==="todos"||g.proveedorId===provF)).sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha)));
  const totalMes=delMes.reduce((s,g)=>s+(+g.monto||0),0);
  const totalEf=delMes.filter(g=>(g.medio||"Efectivo")==="Efectivo").reduce((s,g)=>s+(+g.monto||0),0);
  const porCat={};delMes.forEach(g=>{const c=g.categoria||"Otros";porCat[c]=porCat[c]||{n:0,m:0};porCat[c].n++;porCat[c].m+=+g.monto||0;});
  const catsOrd=Object.entries(porCat).sort((a,b)=>b[1].m-a[1].m);
  // Por proveedor: lo comprado (lotes registrados) frente a lo pagado
  const resProv=prov.map(p=>{
    const comprado=(data.lotes||[]).filter(l=>l.proveedorId===p.id&&!l.inicial).reduce((a,l)=>a+(+l.cantidadInicial||0)*(+l.costoUnitario||0),0);
    const pagosP=data.gastos.filter(g=>g.proveedorId===p.id);
    const pagado=pagosP.reduce((a,g)=>a+(+g.monto||0),0)+(data.pagosProveedor||[]).filter(g=>g.proveedorId===p.id).reduce((a,g)=>a+(+g.monto||0),0);
    const esteMes=pagosP.filter(g=>g.fecha?.startsWith(mes)).reduce((a,g)=>a+(+g.monto||0),0);
    return{p,comprado,pagado,esteMes,saldo:comprado-pagado};
  }).filter(r=>r.comprado>0||r.pagado>0).sort((a,b)=>b.pagado-a.pagado);
  const exportar=()=>descargarCSV("salidas_"+mes+".csv",[["Fecha","Categoría","Proveedor / descripción","Máquina","Medio","Monto","Comentario","Registró"],...[...lista].reverse().map(g=>[g.fecha,g.categoria||"Otros",g.proveedorNombre||g.descripcion,(data.maquinas.find(m=>m.id===g.maquinaId)||{}).nombre||"General",g.medio||"Efectivo",(+g.monto).toFixed(2),g.comentario||"",g.usuarioNombre||""])]);
  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      <div className="cards">
        <div className="card"><div className="card-label">Salidas de {nombreMes(mes)}</div><div className="card-value red">{fmt(totalMes)}</div><div className="card-sub">{delMes.length} registros</div></div>
        <div className="card"><div className="card-label">Pagado en efectivo</div><div className="card-value amber">{fmt(totalEf)}</div><div className="card-sub">salió de la caja</div></div>
        <div className="card"><div className="card-label">Por banco, Yape u otro</div><div className="card-value">{fmt(totalMes-totalEf)}</div></div>
      </div>
      {catsOrd.length>0&&<div className="section">
        <div className="section-header"><h3>En qué se fue la plata — {nombreMes(mes)}</h3></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Categoría</th><th>Registros</th><th>Monto</th><th>%</th></tr></thead>
          <tbody>{catsOrd.map(([c,v])=><tr key={c} style={{cursor:"pointer"}} onClick={()=>setCatF(catF===c?"todas":c)}><td><strong>{c}</strong></td><td>{v.n}</td><td style={{color:"var(--red)",fontWeight:700}}>{fmt(v.m)}</td><td>{totalMes>0?(v.m/totalMes*100).toFixed(0):0}%</td></tr>)}</tbody>
        </table></div>
      </div>}
      <div className="section">
        <div className="section-header"><h3>Presupuesto del mes — {nombreMes(mes)}</h3></div>
        <div style={{fontSize:12,color:"var(--muted)",marginBottom:8}}>Pon cuánto piensas gastar al mes en cada categoría (se repite todos los meses). Se pone naranja desde el 80% y rojo al pasarte. Escribe el monto y sal del campo: se guarda solo.</div>
        <div className="table-wrap"><table>
          <thead><tr><th>Categoría</th><th>Presupuesto (S/ al mes)</th><th>Gastado</th><th>Avance</th></tr></thead>
          <tbody>{CAT_SALIDAS.map((c,ci)=>{
            const pr=(data.presupuestos||[]).find(p=>p.categoria===c);const bud=+(pr?.monto)||0;const gas=(porCat[c]||{m:0}).m;const pc=bud>0?gas/bud*100:0;
            const col=pc>100?"var(--red)":pc>=80?"#f97316":"var(--green)";
            return(<tr key={c}><td><strong>{c}</strong></td>
              <td><label className="pres-inp"><span>S/</span><input type="number" step="1" min="0" key={c+bud} defaultValue={bud||""} placeholder="Sin límite" onBlur={e=>{const v=+e.target.value||0;if(v!==bud){const pid="pres-"+(data.zonaActual?data.zonaActual.nombre+"-":"")+ci;save("presupuestos",pid,{id:pid,categoria:c,monto:v});}}}/></label></td>
              <td>{fmt(gas)}</td>
              <td>{bud>0?<div style={{display:"flex",alignItems:"center",gap:8}}><div style={{flex:1,minWidth:80,height:8,background:"rgba(0,0,0,.08)",borderRadius:4,overflow:"hidden"}}><div style={{width:Math.min(100,pc)+"%",height:"100%",background:col}}/></div><span style={{fontSize:11,fontWeight:700,color:col,minWidth:44}}>{pc.toFixed(0)}%</span></div>:<span style={{color:"var(--muted)",fontSize:11}}>—</span>}</td></tr>);
          })}</tbody>
        </table></div>
      </div>
      <div className="section">
        <div className="section-header"><h3>Salidas de efectivo — {nombreMes(mes)}</h3>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
            <select className="inp-s" value={catF} onChange={e=>setCatF(e.target.value)}><option value="todas">Todas las categorías</option>{CAT_SALIDAS.map(c=><option key={c} value={c}>{c}</option>)}</select>
            <select className="inp-s" value={provF} onChange={e=>setProvF(e.target.value)}><option value="todos">Todos los proveedores</option>{prov.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}</select>
            <button className="btn btn-secondary btn-sm" onClick={exportar} disabled={!lista.length}>⬇ Excel (CSV)</button>
            <button className="btn btn-primary btn-sm" onClick={abrirNuevo}><Icon name="plus" size={13}/> Registrar salida</button>
          </div>
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>Fecha</th><th>Categoría</th><th>A quién / detalle</th><th>Máquina</th><th>Medio</th><th>Monto</th><th>Acciones</th></tr></thead>
          <tbody>
            {lista.length===0?<tr><td colSpan={7} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin salidas registradas con este filtro en {nombreMes(mes)}</td></tr>
            :lista.map(g=>{
              const maq=data.maquinas.find(m=>m.id===g.maquinaId);
              return(<tr key={g.id}>
                <td style={{color:"var(--muted)"}}>{fechaDMY(g.fecha)}</td>
                <td><span className="badge amber">{g.categoria||"Otros"}</span></td>
                <td><strong>{g.proveedorNombre||g.descripcion}</strong>{g.proveedorNombre&&g.descripcion&&g.descripcion!=="Pago a "+g.proveedorNombre?<div style={{fontSize:11,color:"var(--muted)"}}>{g.descripcion}</div>:null}{g.comentario&&<div style={{fontSize:11,color:"var(--muted)"}}>💬 {g.comentario}</div>}{g.usuarioNombre&&<div style={{fontSize:10,color:"var(--muted)"}}>registró {g.usuarioNombre}</div>}</td>
                <td style={{color:"var(--muted)"}}>{maq?maq.nombre:"General"}</td>
                <td style={{color:"var(--muted)"}}>{g.medio||"Efectivo"}</td>
                <td style={{color:"var(--red)",fontWeight:700}}>{fmt(g.monto)}</td>
                <td><div style={{display:"flex",gap:5}}>
                  <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(g)}><Icon name="edit" size={12}/></button>
                  <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(g)}><Icon name="trash" size={12}/></button>
                </div></td>
              </tr>);
            })}
          </tbody>
        </table></div>
      </div>
      {resProv.length>0&&<div className="section">
        <div className="section-header"><h3>Por proveedor (acumulado)</h3></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Proveedor</th><th>Comprado (lotes)</th><th>Pagado</th><th>Pagado en {nombreMes(mes)}</th><th>Saldo por pagar</th></tr></thead>
          <tbody>{resProv.map(r=><tr key={r.p.id}><td><strong>{r.p.nombre}</strong></td><td>{fmt(r.comprado)}</td><td>{fmt(r.pagado)}</td><td>{r.esteMes>0?fmt(r.esteMes):"—"}</td><td style={{fontWeight:700,color:r.saldo>0.5?"var(--amber)":r.saldo<-0.5?"var(--blue)":"var(--muted)"}}>{r.saldo>0.5?fmt(r.saldo):r.saldo<-0.5?"A favor "+fmt(-r.saldo):"—"}</td></tr>)}</tbody>
        </table></div>
        <div style={{fontSize:11,color:"var(--muted)",marginTop:8}}>«Comprado» suma los lotes registrados (sin el stock inicial). Si pagaste algo antes de usar el sistema, el saldo no lo sabe: regístralo como pago para que cuadre.</div>
      </div>}
      {modal&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>{editando?"Editar salida":"Registrar salida de dinero"}</h3><CloseBtn onClick={()=>{setModal(false);setEditando(null);}}/></div>
        <div className="form-row">
          <div className="form-group"><label>Fecha</label><input type="date" value={form.fecha} onChange={e=>setForm({...form,fecha:e.target.value})}/></div>
          <div className="form-group"><label>Categoría</label><select value={form.categoria} onChange={e=>setForm({...form,categoria:e.target.value})}>{CAT_SALIDAS.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
        </div>
        {esProv&&<div className="form-group"><label>Proveedor</label><select value={form.proveedorId} onChange={e=>setForm({...form,proveedorId:e.target.value})}><option value="">Elige el proveedor…</option>{prov.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}</select></div>}
        <div className="form-group"><label>{esProv?"Detalle (opcional)":"Descripción"}</label><input value={form.descripcion} onChange={e=>setForm({...form,descripcion:e.target.value})} placeholder={esProv?"Ej.: abono factura 123":"Ej.: gasolina de la ruta, recibo de luz…"}/></div>
        <div className="form-row">
          <div className="form-group"><label>Monto (S/)</label><input type="number" step="0.01" min="0" value={form.monto} onChange={e=>setForm({...form,monto:e.target.value})}/></div>
          <div className="form-group"><label>Cómo pagaste</label><select value={form.medio} onChange={e=>setForm({...form,medio:e.target.value})}>{MEDIOS_SALIDA.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
        </div>
        {!esProv&&<div className="form-group"><label>Máquina (opcional)</label>
          <select value={form.maquinaId} onChange={e=>setForm({...form,maquinaId:e.target.value})}>
            <option value="">General (todas las máquinas)</option>
            {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
          </select>
        </div>}
        <div className="form-group"><label>Comentario (opcional)</label><input value={form.comentario} onChange={e=>setForm({...form,comentario:e.target.value})}/></div>
        {CAT_NO_OP.has(form.categoria)&&<div style={{fontSize:11,color:"var(--muted)",marginBottom:8}}>ℹ️ Esta categoría no resta de la utilidad del Dashboard (ya se cuenta por otro lado), pero sí aparece en el Flujo de caja con el monto real.</div>}
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button><button className="btn btn-primary" onClick={doSave}>{editando?"Guardar cambios":"Guardar"}</button></div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto={`¿Eliminar esta salida (${confirmDel.proveedorNombre||confirmDel.descripcion}, ${fmt(confirmDel.monto)})?`} onConfirm={()=>{del("gastos",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── Devoluciones a clientes: dinero que le devolvemos al cliente por fallas, atascos o productos con problemas ───
const MOTIVOS_REEMBOLSO=["Producto atascado","La máquina no entregó el producto","Cobro doble / error de pago","Falla de la máquina","Producto vencido o en mal estado","Producto equivocado","Otro"];
const MEDIOS_REEMBOLSO=["Efectivo","Yape","Plin","Otro"];
function descargarCSV(nombre,filas){
  try{
    const esc=(v)=>{const t=String(v==null?"":v);return /[",\n;]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
    const txt="﻿"+filas.map(f=>f.map(esc).join(",")).join("\n");
    const url=URL.createObjectURL(new Blob([txt],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download=nombre;document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e){notificar("No se pudo descargar el archivo","error");}
}
function RepTablaDev({titulo,filas,total,colExtra=null,vacio="Sin datos"}){
  return(
    <div className="section" style={{marginBottom:14}}>
      <div className="section-header"><h3>{titulo}</h3></div>
      <div className="table-wrap"><table>
        <thead><tr><th>#</th><th>Detalle</th><th>Veces</th><th>Monto</th><th style={{minWidth:110}}>% del total</th>{colExtra&&<th>{colExtra.titulo}</th>}</tr></thead>
        <tbody>
          {filas.length===0?<tr><td colSpan={colExtra?6:5} style={{textAlign:"center",color:"var(--muted)",padding:16}}>{vacio}</td></tr>
          :filas.map((f,i)=>{const pct=total>0?f.monto/total*100:0;return(
            <tr key={f.k}>
              <td style={{color:"var(--muted)"}}>{i+1}</td>
              <td><strong>{f.label}</strong>{f.sub&&<div style={{fontSize:11,color:"var(--muted)"}}>{f.sub}</div>}</td>
              <td>{f.n}</td>
              <td style={{color:"var(--red)",fontWeight:700}}>{fmt(f.monto)}</td>
              <td><div style={{display:"flex",alignItems:"center",gap:6}}><div style={{flex:1,height:6,background:"var(--surface2)",borderRadius:4}}><div style={{width:Math.min(100,pct)+"%",height:6,background:"var(--accent)",borderRadius:4}}/></div><span style={{fontSize:11,color:"var(--muted)",minWidth:34}}>{pct.toFixed(0)}%</span></div></td>
              {colExtra&&<td>{colExtra.render(f)}</td>}
            </tr>);})}
        </tbody>
      </table></div>
    </div>
  );
}
function DevolucionesClientes({data,save,del,esAdmin=false,maqsFiltro=null,sesionUsuario=null}){
  const [vista,setVista]=useState("registros");
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [mes,setMes]=useState(ahoraLocal().fecha.slice(0,7));
  const maqActivas=data.maquinas.filter(m=>m.activa&&(!maqsFiltro||maqsFiltro.includes(m.id)));
  const nuevoForm=()=>{const a=ahoraLocal();return{fecha:a.fecha,hora:a.hora.slice(0,5),cliente:"",telefono:"",maquinaId:"",sede:"",espiral:"",productoNombre:"",motivo:MOTIVOS_REEMBOLSO[0],monto:"",medio:"Efectivo",observacion:""};};
  const [form,setForm]=useState(nuevoForm);
  const todas=data.devolucionesClientes||[];
  const miNombre=sesionUsuario?.nombre||"";
  // El administrador ve todo; el abastecedor solo lo que él registró
  const visibles=esAdmin?todas:todas.filter(d=>d.registradoPor===miNombre);
  const delMes=visibles.filter(d=>d.fecha?.startsWith(mes)).sort((a,b)=>((b.fecha||"")+(b.hora||"")).localeCompare((a.fecha||"")+(a.hora||"")));
  const totalMes=delMes.reduce((s,d)=>s+(d.monto||0),0);
  const maqDe=(id)=>data.maquinas.find(m=>m.id===id);
  const ventasMes=data.ventas.filter(v=>v.fecha?.startsWith(mes));
  const ingMes=ventasMes.reduce((s,v)=>s+(v.ingreso||0),0);

  const abrirNuevo=()=>{setForm(nuevoForm());setEditando(null);setModal(true);};
  const abrirEditar=(d)=>{setForm({fecha:d.fecha,hora:d.hora||"",cliente:d.cliente||"",telefono:d.telefono||"",maquinaId:d.maquinaId||"",sede:d.sede||"",espiral:d.espiral||"",productoNombre:d.productoNombre||"",motivo:d.motivo||MOTIVOS_REEMBOLSO[0],monto:String(d.monto??""),medio:d.medio||"Efectivo",observacion:d.observacion||""});setEditando(d);setModal(true);};
  const elegirMaquina=(id)=>{const m=maqDe(id);setForm(f=>({...f,maquinaId:id,sede:m?(m.ubicacion||""):""}));};
  const doSave=async()=>{
    if(!form.cliente.trim()){notificar("Falta el nombre del cliente","error");return;}
    if(!form.telefono.trim()){notificar("Falta el número de Yape o celular del cliente","error");return;}
    if(!form.maquinaId){notificar("Elige la máquina","error");return;}
    if(!(+form.monto>0)){notificar("Pon el monto devuelto","error");return;}
    const prod=form.productoNombre.trim()?data.productos.find(p=>String(p.nombre).trim().toLowerCase()===form.productoNombre.trim().toLowerCase()):null;
    const base={fecha:form.fecha,hora:form.hora,cliente:form.cliente.trim(),telefono:form.telefono.trim(),sede:form.sede.trim(),maquinaId:form.maquinaId,espiral:form.espiral.trim(),productoId:prod?prod.id:null,productoNombre:form.productoNombre.trim(),motivo:form.motivo,monto:+(+form.monto).toFixed(2),medio:form.medio,observacion:form.observacion.trim()};
    if(editando)await save("devolucionesClientes",editando.id,{...editando,...base});
    else{const id=uid();await save("devolucionesClientes",id,{id,...base,registradoPor:miNombre});}
    notificar("Devolución a cliente registrada: "+fmt(base.monto));
    setModal(false);setEditando(null);setForm(nuevoForm());
  };

  // ── Reportes ──
  const agrupa=(rows,keyFn,labelFn,subFn=null)=>{const o={};rows.forEach(d=>{const k=keyFn(d)||"—";if(!o[k])o[k]={k,label:labelFn(d),sub:subFn?subFn(d):null,n:0,monto:0};o[k].n++;o[k].monto+=d.monto||0;});return Object.values(o).sort((a,b)=>b.monto-a.monto||b.n-a.n);};
  const rep=(()=>{
    const rows=delMes;
    const porMaq=agrupa(rows,d=>d.maquinaId,d=>(maqDe(d.maquinaId)?.nombre||"Máquina eliminada"),d=>d.sede||maqDe(d.maquinaId)?.ubicacion||"");
    const porMotivo=agrupa(rows,d=>d.motivo,d=>d.motivo||"Sin motivo");
    const porSede=agrupa(rows,d=>(d.sede||"").trim().toLowerCase(),d=>d.sede||"Sin sede");
    const porProd=agrupa(rows,d=>(d.productoNombre||"").trim().toLowerCase(),d=>d.productoNombre||"No especificado");
    const porCli=agrupa(rows,d=>(d.telefono||d.cliente||"").trim().toLowerCase(),d=>d.cliente||"—",d=>d.telefono||"");
    const porPers=agrupa(rows,d=>d.registradoPor,d=>d.registradoPor||"Sin registrar");
    const meses=[];const hoy=ahoraLocal().fecha;let [y,m]=hoy.slice(0,7).split("-").map(Number);
    for(let i=0;i<6;i++){const ym=y+"-"+String(m).padStart(2,"0");const rr=todas.filter(d=>d.fecha?.startsWith(ym));meses.push({ym,n:rr.length,monto:rr.reduce((s,d)=>s+(d.monto||0),0)});m--;if(m===0){m=12;y--;}}
    return{porMaq,porMotivo,porSede,porProd,porCli,porPers,meses:meses.reverse()};
  })();
  const maxMes=Math.max(1,...rep.meses.map(x=>x.monto));
  const ventasDeMaq=(id)=>ventasMes.filter(v=>v.maquinaId===id).reduce((s,v)=>s+(v.ingreso||0),0);
  const exportar=()=>{
    const cab=["Fecha","Hora","Cliente","Yape/Celular","Sede","Máquina","Espiral","Producto","Motivo","Monto (S/)","Medio","Registrado por","Observación"];
    descargarCSV("devoluciones-a-clientes-"+mes+".csv",[cab,...[...delMes].reverse().map(d=>[d.fecha,d.hora,d.cliente,d.telefono,d.sede,maqDe(d.maquinaId)?.nombre||"",d.espiral,d.productoNombre,d.motivo,(d.monto||0).toFixed(2),d.medio,d.registradoPor,d.observacion])]);
  };

  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      {esAdmin&&<div className="tabbar" style={{marginBottom:14}}>
        {[["registros","📋 Registros"],["reportes","📊 Reportes"]].map(([k,l])=>(
          <button key={k} className={`tab-pill ${vista===k?"active":""}`} onClick={()=>setVista(k)}>{l}</button>
        ))}
      </div>}
      <div className="cards">
        <div className="card"><div className="card-label">Devuelto a clientes</div><div className="card-value red">{fmt(totalMes)}</div><div className="card-sub">{nombreMes(mes)}</div></div>
        <div className="card"><div className="card-label">Cantidad</div><div className="card-value blue">{delMes.length}</div><div className="card-sub">devoluciones</div></div>
        <div className="card"><div className="card-label">Promedio</div><div className="card-value">{fmt(delMes.length?totalMes/delMes.length:0)}</div><div className="card-sub">por devolución</div></div>
        {esAdmin&&<div className="card"><div className="card-label">% de las ventas</div><div className="card-value amber">{ingMes>0?(totalMes/ingMes*100).toFixed(2):"0.00"}%</div><div className="card-sub">de {fmt(ingMes)} vendidos</div></div>}
      </div>

      {vista==="registros"&&(
        <div className="section">
          <div className="section-header"><h3>Devoluciones a clientes — {nombreMes(mes)}</h3>
            <div style={{display:"flex",gap:6}}>
              {esAdmin&&delMes.length>0&&<button className="btn btn-secondary btn-sm" onClick={exportar}>⬇️ Excel (CSV)</button>}
              <button className="btn btn-primary btn-sm" onClick={abrirNuevo}><Icon name="plus" size={13}/> Registrar</button>
            </div>
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th>Fecha</th><th>Cliente</th><th>Yape / Cel.</th><th>Sede</th><th>Máquina</th><th>Producto</th><th>Motivo</th><th>Monto</th><th>Medio</th><th>Registró</th>{esAdmin&&<th>Acciones</th>}</tr></thead>
            <tbody>
              {delMes.length===0?<tr><td colSpan={esAdmin?11:10} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin devoluciones en {nombreMes(mes)}</td></tr>
              :delMes.map(d=>(
                <tr key={d.id}>
                  <td style={{color:"var(--muted)",whiteSpace:"nowrap"}}>{d.fecha}{d.hora&&<div style={{fontSize:11}}>{d.hora}</div>}</td>
                  <td><strong>{d.cliente}</strong></td>
                  <td>{d.telefono}</td>
                  <td style={{fontSize:12,color:"var(--muted)"}}>{d.sede||"—"}</td>
                  <td>{maqDe(d.maquinaId)?.nombre||"—"}{d.espiral&&<div style={{fontSize:11,color:"var(--muted)"}}>Espiral {d.espiral}</div>}</td>
                  <td style={{fontSize:12}}>{d.productoNombre||"—"}</td>
                  <td style={{fontSize:12}}>{d.motivo}{d.observacion&&<div style={{fontSize:11,color:"var(--muted)"}}>{d.observacion}</div>}</td>
                  <td style={{color:"var(--red)",fontWeight:700,whiteSpace:"nowrap"}}>{fmt(d.monto)}</td>
                  <td><span className="badge">{d.medio||"Efectivo"}</span></td>
                  <td style={{fontSize:12,color:"var(--muted)"}}>{d.registradoPor||"—"}</td>
                  {esAdmin&&<td><div style={{display:"flex",gap:5}}>
                    <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(d)}><Icon name="edit" size={12}/></button>
                    <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(d)}><Icon name="trash" size={12}/></button>
                  </div></td>}
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      )}

      {vista==="reportes"&&esAdmin&&(
        <>
          <div className="section" style={{marginBottom:14}}>
            <div className="section-header"><h3>Últimos 6 meses</h3></div>
            <div className="table-wrap"><table>
              <thead><tr><th>Mes</th><th>Devoluciones</th><th>Monto</th><th style={{minWidth:140}}></th></tr></thead>
              <tbody>{rep.meses.map(x=>(
                <tr key={x.ym} style={x.ym===mes?{background:"rgba(245,158,11,.08)"}:undefined}>
                  <td><strong>{nombreMes(x.ym)}</strong></td><td>{x.n}</td><td style={{color:"var(--red)",fontWeight:700}}>{fmt(x.monto)}</td>
                  <td><div style={{height:6,background:"var(--surface2)",borderRadius:4}}><div style={{width:(x.monto/maxMes*100)+"%",height:6,background:"var(--red)",borderRadius:4}}/></div></td>
                </tr>))}</tbody>
            </table></div>
          </div>
          <RepTablaDev titulo={"Por máquina — "+nombreMes(mes)} filas={rep.porMaq} total={totalMes} vacio="Sin devoluciones en este mes"
            colExtra={{titulo:"% de sus ventas",render:(f)=>{const v=ventasDeMaq(f.k);return v>0?<span style={{color:f.monto/v>0.03?"var(--red)":"var(--muted)",fontWeight:600}}>{(f.monto/v*100).toFixed(2)}%</span>:"—";}}}/>
          <RepTablaDev titulo="Por motivo" filas={rep.porMotivo} total={totalMes}/>
          <RepTablaDev titulo="Por sede" filas={rep.porSede} total={totalMes}/>
          <RepTablaDev titulo="Por producto" filas={rep.porProd} total={totalMes}/>
          <RepTablaDev titulo="Clientes con devoluciones" filas={rep.porCli} total={totalMes}
            colExtra={{titulo:"Alerta",render:(f)=>f.n>=3?<span className="badge red">⚠️ {f.n} veces</span>:f.n===2?<span className="badge amber">2 veces</span>:"—"}}/>
          <RepTablaDev titulo="Registradas por" filas={rep.porPers} total={totalMes}/>
        </>
      )}

      {modal&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>{editando?"Editar devolución":"Registrar devolución a cliente"}</h3><CloseBtn onClick={()=>{setModal(false);setEditando(null);}}/></div>
        <div style={{fontSize:11,color:"var(--muted)",marginBottom:10}}>Dinero que le devolvemos al cliente por fallas, atascos o productos con problemas.</div>
        <div className="form-row">
          <div className="form-group"><label>Nombre del cliente</label><input value={form.cliente} onChange={e=>setForm({...form,cliente:e.target.value})} placeholder="Nombre y apellido"/></div>
          <div className="form-group"><label>Número de Yape / celular</label><input type="tel" inputMode="tel" value={form.telefono} onChange={e=>setForm({...form,telefono:e.target.value})} placeholder="9XX XXX XXX"/></div>
        </div>
        <div className="form-group"><label>Máquina</label>
          <select value={form.maquinaId} onChange={e=>elegirMaquina(e.target.value)}>
            <option value="">Seleccionar máquina...</option>
            {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
          </select>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Sede</label><input value={form.sede} onChange={e=>setForm({...form,sede:e.target.value})} placeholder="Se completa al elegir la máquina"/></div>
          <div className="form-group"><label>Espiral (opcional)</label><input value={form.espiral} onChange={e=>setForm({...form,espiral:e.target.value})} placeholder="Ej: 12"/></div>
        </div>
        <div className="form-group"><label>Producto (opcional)</label>
          <input list="dl-prod-dev" value={form.productoNombre} onChange={e=>setForm({...form,productoNombre:e.target.value})} placeholder="Escribe o elige el producto"/>
          <datalist id="dl-prod-dev">{data.productos.map(p=><option key={p.id} value={p.nombre}/>)}</datalist>
        </div>
        <div className="form-group"><label>Motivo</label>
          <select value={form.motivo} onChange={e=>setForm({...form,motivo:e.target.value})}>{MOTIVOS_REEMBOLSO.map(mo=><option key={mo}>{mo}</option>)}</select>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Monto devuelto (S/)</label><input type="number" step="0.01" min="0" value={form.monto} onChange={e=>setForm({...form,monto:e.target.value})}/></div>
          <div className="form-group"><label>Cómo se devolvió</label>
            <select value={form.medio} onChange={e=>setForm({...form,medio:e.target.value})}>{MEDIOS_REEMBOLSO.map(me=><option key={me}>{me}</option>)}</select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Fecha</label><input type="date" value={form.fecha} onChange={e=>setForm({...form,fecha:e.target.value})}/></div>
          <div className="form-group"><label>Hora</label><input type="time" value={form.hora} onChange={e=>setForm({...form,hora:e.target.value})}/></div>
        </div>
        <div className="form-group"><label>Observación (opcional)</label><textarea rows={2} value={form.observacion} onChange={e=>setForm({...form,observacion:e.target.value})} placeholder="Detalle de lo que pasó" style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",background:"#ffffff",border:"1px solid rgba(245,158,11,.3)",borderRadius:8,color:"var(--text)",fontSize:14,fontFamily:"'DM Sans',sans-serif",outline:"none",resize:"vertical"}}/></div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button><button className="btn btn-primary" onClick={doSave}>{editando?"Guardar cambios":"Guardar"}</button></div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto={`¿Eliminar la devolución de ${confirmDel.cliente} por ${fmt(confirmDel.monto)}?`} onConfirm={()=>{del("devolucionesClientes",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── Abastecimiento: qué máquinas necesitan recarga (estimado con las ventas de Atento, sin usar el almacén) ───
const CFG_RECARGA_DEF={r1:4,r2:10,r3:5,otras:10,pronto:50,urgente:70};
function leerCfgRecarga(){try{const j=JSON.parse(localStorage.getItem("gamatic_cfg_recarga")||"null");if(j&&Object.keys(CFG_RECARGA_DEF).every(k=>+j[k]>=0))return j;}catch(e){}return CFG_RECARGA_DEF;}
// Cuántas unidades entran en cada espiral según su número
const capEspiral=(n,c)=>(n>=1&&n<=10)?+c.r1:(n>=11&&n<=40)?+c.r2:(n>=41&&n<=60)?+c.r3:+c.otras;
function estimarRecargas(data,cfg){
  const hoy=ahoraLocal().fecha;
  const desde60=sumarDias(hoy,-60);
  const out=[];
  (data.maquinas||[]).filter(m=>m.activa&&m.tipo!=="cafetera"&&!(data.cafeteras||[]).some(c=>c.maquinaId===m.id)).forEach(m=>{
    // Última recarga: el registro manual o la última foto de recarga (planograma), lo que sea más reciente
    const cand=[];
    (data.recargas||[]).filter(r=>r.maquinaId===m.id).forEach(r=>cand.push({fecha:r.fecha,hora:r.hora||"12:00:00",origen:"manual"}));
    (data.planogramas||[]).filter(p=>p.maquinaId===m.id).forEach(p=>cand.push({fecha:p.fecha,hora:p.hora||"12:00:00",origen:"foto"}));
    cand.sort((a,b)=>(b.fecha+b.hora).localeCompare(a.fecha+a.hora));
    const u=cand[0]||null;
    // Espirales que tiene la máquina: las que han vendido en los últimos 60 días
    const conocidas={};
    (data.ventas||[]).filter(v=>v.maquinaId===m.id&&v.fecha>=desde60).forEach(v=>{const n=parseInt(v.espiral,10);if(n>=1&&n<=99)conocidas[n]=true;});
    const nums=Object.keys(conocidas).map(Number);
    if(!u){out.push({m,u:null,nivel:"sinFecha",pct:0,vendidas:0,cap:0,vacias:[],nEsp:nums.length,dias:null,udsDia:0});return;}
    if(!nums.length){out.push({m,u,nivel:"sinDatos",pct:0,vendidas:0,cap:0,vacias:[],nEsp:0,dias:null,udsDia:0});return;}
    const vendEsp={};let vendidas=0;
    (data.ventas||[]).filter(v=>v.maquinaId===m.id&&(v.fecha>u.fecha||(v.fecha===u.fecha&&u.hora<="12:00:00"))).forEach(v=>{
      const n=parseInt(v.espiral,10);vendidas+=(v.cantidad||1);
      if(n>=1&&n<=99)vendEsp[n]=(vendEsp[n]||0)+(v.cantidad||1);
    });
    let cap=0,usado=0;const vacias=[];
    nums.sort((a,b)=>a-b).forEach(n=>{const c=capEspiral(n,cfg);cap+=c;const s=vendEsp[n]||0;usado+=Math.min(s,c);if(s>=c)vacias.push(n);});
    const pct=cap>0?usado/cap*100:0;
    const dias=Math.max(0,Math.round((new Date(hoy+"T12:00:00")-new Date(u.fecha+"T12:00:00"))/86400000));
    const nivel=pct>=+cfg.urgente?"urgente":pct>=+cfg.pronto?"pronto":"ok";
    out.push({m,u,nivel,pct,vendidas,cap,vacias,nEsp:nums.length,dias,udsDia:vendidas/Math.max(1,dias)});
  });
  const orden={urgente:0,pronto:1,sinFecha:2,sinDatos:3,ok:4};
  return out.sort((a,b)=>(orden[a.nivel]-orden[b.nivel])||(b.pct-a.pct));
}
function Abastecimiento({data,save,sesionUsuario=null}){
  const [cfg,setCfg]=useState(leerCfgRecarga);
  const cambiar=(k,v)=>{const n={...cfg,[k]:v};setCfg(n);try{if(Object.keys(CFG_RECARGA_DEF).every(x=>n[x]!==""&&+n[x]>=0))localStorage.setItem("gamatic_cfg_recarga",JSON.stringify(n));}catch(e){}};
  const cfgOk=Object.fromEntries(Object.keys(CFG_RECARGA_DEF).map(k=>[k,+cfg[k]||0]));
  const filas=estimarRecargas(data,cfgOk);
  const [modal,setModal]=useState(null);
  const guardar=async()=>{
    if(!modal.fecha)return;
    const id=uid();
    await save("recargas",id,{id,maquinaId:modal.m.id,fecha:modal.fecha,hora:modal.hora?modal.hora+":00":"12:00:00",registradoPor:sesionUsuario?.nombre||"",nota:(modal.nota||"").trim()});
    notificar("Recarga registrada en "+String(modal.m.nombre).trim());
    setModal(null);
  };
  const abrir=(m,sinFecha)=>{const a=ahoraLocal();setModal({m,sinFecha,fecha:a.fecha,hora:a.hora.slice(0,5),nota:""});};
  const cuenta=(n)=>filas.filter(f=>f.nivel===n).length;
  const badge={urgente:["red","🔴 Urgente"],pronto:["amber","🟠 Pronto"],ok:["green","🟢 Bien"],sinFecha:["","❔ Sin fecha de recarga"],sinDatos:["","Sin ventas recientes"]};
  return(
    <div>
      <div className="cards">
        <div className="card"><div className="card-label">🔴 Urgentes</div><div className="card-value red">{cuenta("urgente")}</div><div className="card-sub">desde {cfgOk.urgente}% vendido</div></div>
        <div className="card"><div className="card-label">🟠 Pronto</div><div className="card-value amber">{cuenta("pronto")}</div><div className="card-sub">desde {cfgOk.pronto}% vendido</div></div>
        <div className="card"><div className="card-label">🟢 Bien</div><div className="card-value green">{cuenta("ok")}</div><div className="card-sub">máquinas</div></div>
        <div className="card"><div className="card-label">❔ Sin fecha</div><div className="card-value">{cuenta("sinFecha")}</div><div className="card-sub">registra su última recarga</div></div>
      </div>
      <div style={{fontSize:12,color:"var(--muted)",marginBottom:12,lineHeight:1.6}}>
        Es un <strong>estimado</strong>: se cuentan las unidades vendidas (Atento) desde la última recarga y se comparan con lo que cabe en cada espiral. No usa el almacén. Cuando haya planogramas con el stock real de cada espiral, será exacto.
      </div>
      <div className="section">
        <div className="section-header"><h3>🔄 Máquinas por abastecer</h3></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Máquina</th><th>Última recarga</th><th>Vendidas desde entonces</th><th style={{minWidth:150}}>Vaciado estimado</th><th>Espirales vacías</th><th>Estado</th><th>Acción</th></tr></thead>
          <tbody>
            {filas.length===0?<tr><td colSpan={7} style={{textAlign:"center",color:"var(--muted)",padding:20}}>No hay máquinas trabajando.</td></tr>
            :filas.map(f=>(
              <tr key={f.m.id}>
                <td><strong>{String(f.m.nombre).trim()}</strong><div style={{fontSize:11,color:"var(--muted)"}}>{f.m.ubicacion}</div></td>
                <td style={{fontSize:12}}>{f.u?<>{f.u.fecha}<div style={{fontSize:11,color:"var(--muted)"}}>hace {f.dias} día{f.dias===1?"":"s"} · {f.u.origen==="foto"?"foto de recarga":"registro manual"}</div></>:<span style={{color:"var(--muted)"}}>Sin registrar</span>}</td>
                <td>{f.u&&f.nivel!=="sinDatos"?<><strong>{f.vendidas}</strong> uds<div style={{fontSize:11,color:"var(--muted)"}}>{f.udsDia.toFixed(1)} por día</div></>:"—"}</td>
                <td>{f.cap>0?<div style={{display:"flex",alignItems:"center",gap:6}}><div style={{flex:1,height:8,background:"var(--surface2)",borderRadius:4}}><div style={{width:Math.min(100,f.pct)+"%",height:8,borderRadius:4,background:f.nivel==="urgente"?"var(--red)":f.nivel==="pronto"?"var(--accent)":"var(--green)"}}/></div><strong style={{fontSize:12,minWidth:36}}>{f.pct.toFixed(0)}%</strong></div>:"—"}</td>
                <td style={{fontSize:12}}>{f.cap>0?<>{f.vacias.length} de {f.nEsp}{f.vacias.length>0&&<div style={{fontSize:11,color:"var(--muted)"}}>Esp. {f.vacias.slice(0,10).join(", ")}{f.vacias.length>10?"…":""}</div>}</>:"—"}</td>
                <td><span className={`badge ${badge[f.nivel][0]}`}>{badge[f.nivel][1]}</span></td>
                <td><button className={`btn btn-sm ${f.nivel==="urgente"||f.nivel==="pronto"||f.nivel==="sinFecha"?"btn-primary":"btn-secondary"}`} onClick={()=>abrir(f.m,!f.u)}>{f.u?"✅ Marcar abastecida":"Registrar recarga"}</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
      <details style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:12,padding:"12px 16px",marginTop:14,fontSize:12}}>
        <summary style={{cursor:"pointer",fontWeight:700,fontSize:13}}>⚙️ Capacidad de espirales y avisos</summary>
        <div style={{marginTop:10,color:"var(--muted)",lineHeight:1.6}}>
          Cuántas unidades entran por espiral, según su número, y desde qué % vendido se avisa.
          <div style={{display:"flex",gap:12,flexWrap:"wrap",margin:"10px 0"}}>
            {[["r1","Espirales 1 al 10"],["r2","Espirales 11 al 40"],["r3","Espirales 41 al 60"],["otras","Otras (61 en adelante)"],["pronto","🟠 Pronto desde (%)"],["urgente","🔴 Urgente desde (%)"]].map(([k,l])=>(
              <label key={k} style={{display:"flex",flexDirection:"column",gap:3,fontSize:11}}>{l}
                <input type="number" min="0" value={cfg[k]} onChange={e=>cambiar(k,e.target.value)} style={{width:130,padding:"6px 8px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:13}}/>
              </label>
            ))}
          </div>
          <div style={{fontSize:11}}>Se guarda en este navegador. La última recarga se toma del botón «Marcar abastecida» o de la última foto de recarga que se suba.</div>
        </div>
      </details>
      {modal&&<div className="modal-overlay"><div className="modal" style={{maxWidth:420}}>
        <h3 style={{margin:"0 0 8px"}}>{modal.sinFecha?"Registrar última recarga":"Marcar como abastecida"}</h3>
        <p style={{fontSize:13,margin:"0 0 10px"}}><strong>{String(modal.m.nombre).trim()}</strong> — {modal.m.ubicacion}</p>
        <div className="form-row">
          <div className="form-group"><label>Fecha</label><input type="date" value={modal.fecha} onChange={e=>setModal({...modal,fecha:e.target.value})}/></div>
          <div className="form-group"><label>Hora</label><input type="time" value={modal.hora} onChange={e=>setModal({...modal,hora:e.target.value})}/></div>
        </div>
        <div className="form-group"><label>Nota (opcional)</label><input value={modal.nota} onChange={e=>setModal({...modal,nota:e.target.value})} placeholder="Ej: recarga completa"/></div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-primary" onClick={guardar}>Guardar</button></div>
      </div></div>}
    </div>
  );
}

// ─── Bandeja de recomendaciones: qué decisiones tomar con cada máquina en el mes ───
const SEV_REC={accion:{o:0,l:"🔴 Acción",c:"red"},revisar:{o:1,l:"🟠 Revisar",c:"amber"},oportunidad:{o:2,l:"🟢 Oportunidad",c:"green"},info:{o:3,l:"ℹ️ Dato",c:""}};
function generarRecomendaciones(data,mes,comPOS,movRep){
  const hoy=ahoraLocal().fecha;
  const u=leerUmbralesRent();const uOk={minimo:+u.minimo||0,rent:+u.rent||0,muy:+u.muy||0};
  const [y,mo]=mes.split("-").map(Number);
  const diasMes=new Date(y,mo,0).getDate();
  const esActual=mes===hoy.slice(0,7);
  const diasTrans=esActual?Math.max(1,+hoy.slice(8,10)):diasMes;
  const factorMes=diasTrans/diasMes;
  const prev=sumarDias(mes+"-01",-1).slice(0,7);
  const diasPrev=+sumarDias(mes+"-01",-1).slice(8,10);
  const recargas=esActual?estimarRecargas(data,leerCfgRecarga()):[];
  const out=[];
  (data.maquinas||[]).filter(m=>m.activa&&m.tipo!=="cafetera"&&!(data.cafeteras||[]).some(c=>c.maquinaId===m.id)).forEach(m=>{
    const nom=String(m.nombre).trim();
    const add=(regla,sev,titulo,detalle,accion)=>out.push({id:mes+"|"+m.id+"|"+regla,mes,m,regla,sev,titulo,detalle,accion});
    const vm=data.ventas.filter(v=>v.maquinaId===m.id&&v.fecha?.startsWith(mes));
    const ing=vm.reduce((s,v)=>s+(v.ingreso||0),0);
    const ce=costoDeVentas(data,vm,m);
    const gm=data.gastos.filter(g=>gastoOperativo(g)&&g.maquinaId===m.id&&g.fecha?.startsWith(mes)).reduce((s,g)=>s+(g.monto||0),0);
    const rp=movRep.filter(r=>r.maquinaId===m.id).reduce((s,r)=>s+(r.cantidad||0)*(r.costoUnitario||0),0);
    const dvs=(data.devolucionesClientes||[]).filter(d=>d.maquinaId===m.id&&d.fecha?.startsWith(mes));
    const dv=dvs.reduce((s,d)=>s+(d.monto||0),0);
    const pos=comPOS[m.id]||{efectivo:0,bruto:0,comision:0};
    const util=ing-ce.costo-(m.alquiler||0)-gm-rp-dv-pos.comision-(pos.mensual||0);
    const dias=new Set(vm.map(v=>v.fecha)).size;
    const cal=calificarRentabilidad(util,ing,uOk,uOk.minimo*factorMes,dias);
    const alq=+m.alquiler||0;
    const ingPrev=data.ventas.filter(v=>v.maquinaId===m.id&&v.fecha?.startsWith(prev)).reduce((s,v)=>s+(v.ingreso||0),0);

    // 1. Sin ventas / pérdida / poco rentable / muy rentable
    if(ing<=0){
      add("sin_ventas","accion","Sin ventas este mes","No hay ventas registradas de "+nom+" en el mes.","Revisa si falta subir el reporte de Atento o si la máquina está con falla o apagada. Si ya no opera, pásala a Parada.");
    }else if(cal.nivel==="neg"){
      const alquilerPesa=alq>0&&alq/ing>=0.2;
      add("perdida","accion","Pierde dinero: "+fmt(util),"Utilidad de "+fmt(util)+" sobre ventas de "+fmt(ing)+(alq>0?" (alquiler "+fmt(alq)+")":"")+".",
        alquilerPesa?"El alquiler pesa mucho. Renegocia el alquiler o pide un pago variable según ventas; si no se puede, evalúa reubicarla.":"Revisa precios y costos; si las ventas son bajas por la ubicación, evalúa reubicarla. Si persiste el próximo mes, considera retirarla.");
    }else if(cal.nivel==="poco"){
      const porMargen=cal.margen<uOk.rent;
      add("poco_rentable","revisar","Poco rentable ("+cal.margen.toFixed(0)+"% de margen)","Utilidad "+fmt(util)+(porMargen?" con margen menor a "+uOk.rent+"%.":", menor a la mínima esperada ("+fmt(uOk.minimo*factorMes)+")."),
        porMargen?"Revisa precios de venta y el costo de los productos; cambia los productos de margen bajo.":"Vende poco para lo que cuesta: mejora el surtido con los productos más vendidos, prueba una promoción o evalúa reubicarla.");
    }else if(cal.nivel==="muy"){
      add("muy_rentable","oportunidad","Máquina estrella: "+cal.margen.toFixed(0)+"% de margen","Utilidad "+fmt(util)+" sobre ventas de "+fmt(ing)+".","Prioriza su abastecimiento para que no se quede sin productos y considera ampliar el surtido o poner otra máquina en un lugar parecido.");
    }

    // 2. Alquiler alto frente a ventas
    if(alq>0&&ing>0&&alq/ing>=0.25&&cal.nivel!=="neg"){
      add("alquiler_alto","revisar","El alquiler se lleva el "+(alq/ing*100).toFixed(0)+"% de las ventas","Alquiler "+fmt(alq)+" contra ventas de "+fmt(ing)+" en el mes.","Renegocia el alquiler o propone pagar un porcentaje de las ventas.");
    }

    // 3. Tendencia de ventas por día vs mes anterior
    if(ingPrev>0&&ing>0&&diasTrans>=7){
      const pd=ing/diasTrans,pp=ingPrev/diasPrev,cambio=(pd/pp-1)*100;
      if(cambio<=-25)add("ventas_bajan","revisar","Las ventas bajaron "+Math.abs(cambio).toFixed(0)+"%","Vende "+fmt(pd)+" por día contra "+fmt(pp)+" el mes anterior.","Revisa si hubo fallas o espirales vacías, cambia productos que no rotan y confirma que se está abasteciendo a tiempo.");
      else if(cambio>=25)add("ventas_suben","oportunidad","Las ventas subieron "+cambio.toFixed(0)+"%","Vende "+fmt(pd)+" por día contra "+fmt(pp)+" el mes anterior.","Refuerza su abastecimiento y el stock de los productos que más salen.");
    }

    // 4. Devoluciones a clientes
    if(dvs.length>=3||(ing>0&&dv/ing>=0.03)){
      add("devoluciones","revisar","Muchas devoluciones a clientes","Se devolvieron "+fmt(dv)+" en "+dvs.length+" ocasión(es)"+(ing>0?" ("+(dv/ing*100).toFixed(1)+"% de sus ventas)":"")+".","Probable falla de la máquina o atascos: pide una revisión técnica (ticket de mantenimiento).");
    }

    // 5. POS casi sin uso
    if(m.conPos&&ing>=300){
      const tot=pos.bruto+pos.efectivo;
      if(tot>0&&pos.bruto/tot<0.1)add("pos_sin_uso","info","Casi nadie paga con tarjeta o QR","Solo el "+(pos.bruto/tot*100).toFixed(0)+"% de lo cobrado fue con POS.","Evalúa si conviene mantener el POS en esta máquina o si hay un problema de lectura/conectividad.");
    }

    // 6. Espirales que casi no venden
    {
      const venEsp={},conocidas={};
      data.ventas.filter(v=>v.maquinaId===m.id&&(v.fecha?.startsWith(mes)||v.fecha?.startsWith(prev))).forEach(v=>{const n=parseInt(v.espiral,10);if(n>=1&&n<=99){conocidas[n]=true;if(v.fecha.startsWith(mes))venEsp[n]=(venEsp[n]||0)+(v.cantidad||1);}});
      const nums=Object.keys(conocidas).map(Number);
      const muertas=nums.filter(n=>(venEsp[n]||0)<=1).sort((a,b)=>a-b);
      if(diasTrans>=14&&nums.length>=20&&muertas.length>=3){
        add("espirales_muertas","revisar",muertas.length+" espirales casi no venden","Con 1 venta o ninguna en el mes: espirales "+muertas.slice(0,12).join(", ")+(muertas.length>12?"…":"")+".","Cambia esos productos por otros de mejor rotación.");
      }
    }

    // 7. Abastecimiento (solo mes en curso)
    const rc=recargas.find(r=>r.m.id===m.id);
    if(rc&&(rc.nivel==="urgente"||rc.nivel==="pronto")){
      add("recarga",rc.nivel==="urgente"?"accion":"revisar","Necesita abastecimiento ("+rc.pct.toFixed(0)+"% vendido)","Se vendieron "+rc.vendidas+" unidades desde la última recarga ("+rc.u.fecha+")"+(rc.vacias.length?"; espirales probablemente vacías: "+rc.vacias.slice(0,10).join(", ")+".":"."),"Programa su abastecimiento; en «Máquinas por abastecer» puedes marcarla cuando la recargues.");
    }else if(rc&&rc.nivel==="sinFecha"){
      add("recarga_sin_fecha","info","Falta registrar su última recarga","No hay fecha de última recarga, por eso no se puede estimar cuándo abastecerla.","Regístrala en «Máquinas por abastecer».");
    }

    // 8. Costo estimado
    if(ing>0&&ce.ingS/ing>=0.5){
      add("costo_estimado","info","Costos estimados: "+(ce.ingS/ing*100).toFixed(0)+"% de las ventas","No hay foto de recarga que identifique los productos vendidos, así que la utilidad es aproximada.","Sube la foto de recarga (con «foto pasada» si es antigua) y pulsa Recalcular costos en Rentabilidad.");
    }

    // 9. Recuperación de la inversión
    const inv=inversionTotal(m);
    if(inv>0&&ing>0){
      const utilMes=factorMes<1?((ing-ce.costo-pos.comision)/factorMes)-alq-(pos.mensual||0)-(gm+rp+dv)/factorMes:util;
      if(utilMes>0&&inv/utilMes>24)add("inversion_lenta","revisar","La inversión tardaría "+(inv/utilMes).toFixed(0)+" meses en recuperarse","Inversión "+fmt(inv)+" con utilidad mensual de "+fmt(utilMes)+".","Busca subir ventas o bajar costos; si no mejora, evalúa mover la máquina a un lugar con más tráfico.");
      else if(utilMes<=0)add("inversion_lenta","accion","La inversión no se está recuperando","Inversión "+fmt(inv)+" y utilidad del mes de "+fmt(utilMes)+".","Corrige la rentabilidad de esta máquina o evalúa reubicarla.");
    }
  });
  return out.sort((a,b)=>(SEV_REC[a.sev].o-SEV_REC[b.sev].o)||String(a.m.nombre).localeCompare(String(b.m.nombre)));
}
function Recomendaciones({data,save,sesionUsuario=null}){
  const [mes,setMes]=useState(ahoraLocal().fecha.slice(0,7));
  const [filtroEstado,setFiltroEstado]=useState("pendiente");
  const [filtroSev,setFiltroSev]=useState("todas");
  const [filtroMaq,setFiltroMaq]=useState("todas");
  const [iniR,finR]=rangoDeMes(mes);
  const comPOS=useComisionesPOS(data,iniR,finR);
  const [movRep,setMovRep]=useState([]);
  useEffect(()=>{(async()=>{const {data:r}=await supabase.from("repuestos_movimientos").select("*").eq("tipo","salida").gte("fecha",iniR).lte("fecha",finR);setMovRep(toCamel(r||[]));})().catch(()=>setMovRep([]));},[iniR,finR,(data.ventas||[]).length]);
  const recs=useMemo(()=>generarRecomendaciones(data,mes,comPOS,movRep),[data,mes,comPOS,movRep]);
  const estados={};(data.recomendaciones||[]).forEach(r=>{estados[r.id]=r;});
  const estadoDe=(id)=>estados[id]?.estado||"pendiente";
  const marcar=async(r,estado)=>{
    if(estado==="pendiente"){await save("recomendaciones",r.id,{id:r.id,mes:r.mes,maquinaId:r.m.id,regla:r.regla,estado:"pendiente",usuario:sesionUsuario?.nombre||"",fecha:ahoraLocal().fecha});return;}
    await save("recomendaciones",r.id,{id:r.id,mes:r.mes,maquinaId:r.m.id,regla:r.regla,estado,usuario:sesionUsuario?.nombre||"",fecha:ahoraLocal().fecha});
    notificar(estado==="hecha"?"Marcada como hecha":"Recomendación descartada");
  };
  const maqs=[...new Map(recs.map(r=>[r.m.id,r.m])).values()];
  const cuenta=(est)=>recs.filter(r=>estadoDe(r.id)===est).length;
  const visibles=recs.filter(r=>(filtroEstado==="todas"||estadoDe(r.id)===filtroEstado)&&(filtroSev==="todas"||r.sev===filtroSev)&&(filtroMaq==="todas"||r.m.id===filtroMaq));
  const pend=recs.filter(r=>estadoDe(r.id)==="pendiente");
  const cs=(s)=>pend.filter(r=>r.sev===s).length;
  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      <div className="cards">
        <div className="card"><div className="card-label">🔴 Acción</div><div className="card-value red">{cs("accion")}</div><div className="card-sub">pendientes</div></div>
        <div className="card"><div className="card-label">🟠 Revisar</div><div className="card-value amber">{cs("revisar")}</div><div className="card-sub">pendientes</div></div>
        <div className="card"><div className="card-label">🟢 Oportunidades</div><div className="card-value green">{cs("oportunidad")}</div><div className="card-sub">pendientes</div></div>
        <div className="card"><div className="card-label">✅ Resueltas</div><div className="card-value">{cuenta("hecha")+cuenta("descartada")}</div><div className="card-sub">de {recs.length} en {nombreMes(mes)}</div></div>
      </div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center",marginBottom:10,fontSize:12,color:"var(--muted)"}}>
        Mostrar:
        {[["pendiente","Pendientes"],["hecha","Hechas"],["descartada","Descartadas"],["todas","Todas"]].map(([k,l])=>(
          <button key={k} className={`btn btn-sm ${filtroEstado===k?"btn-primary":"btn-secondary"}`} onClick={()=>setFiltroEstado(k)}>{l}{k!=="todas"?" ("+cuenta(k)+")":""}</button>
        ))}
        <select value={filtroSev} onChange={e=>setFiltroSev(e.target.value)} style={{padding:"6px 8px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:12}}>
          <option value="todas">Todas las prioridades</option>{Object.entries(SEV_REC).map(([k,v])=><option key={k} value={k}>{v.l}</option>)}
        </select>
        <select value={filtroMaq} onChange={e=>setFiltroMaq(e.target.value)} style={{padding:"6px 8px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:12}}>
          <option value="todas">Todas las máquinas</option>{maqs.map(m=><option key={m.id} value={m.id}>{String(m.nombre).trim()}</option>)}
        </select>
      </div>
      {visibles.length===0
        ?<div style={{padding:30,textAlign:"center",color:"var(--muted)",fontSize:13}}>{recs.length===0?"Sin recomendaciones para "+nombreMes(mes)+".":filtroEstado==="pendiente"?"🎉 No tienes recomendaciones pendientes con estos filtros.":"Nada para mostrar con estos filtros."}</div>
        :visibles.map(r=>{
          const est=estadoDe(r.id);const sv=SEV_REC[r.sev];
          return(
            <div key={r.id} style={{background:"var(--surface)",border:"1px solid var(--border)",borderLeft:"4px solid "+(r.sev==="accion"?"var(--red)":r.sev==="revisar"?"var(--accent)":r.sev==="oportunidad"?"var(--green)":"var(--muted)"),borderRadius:10,padding:"12px 14px",marginBottom:10,opacity:est==="pendiente"?1:.6}}>
              <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginBottom:4}}>
                <span className={`badge ${sv.c}`}>{sv.l}</span>
                <strong style={{fontSize:13}}>{String(r.m.nombre).trim()}</strong>
                <span style={{fontSize:11,color:"var(--muted)"}}>{r.m.ubicacion}</span>
                {est!=="pendiente"&&<span className="badge" style={{marginLeft:"auto"}}>{est==="hecha"?"✅ Hecha":"🚫 Descartada"}{estados[r.id]?.usuario?" · "+estados[r.id].usuario:""}</span>}
              </div>
              <div style={{fontWeight:700,fontSize:14,marginBottom:3}}>{r.titulo}</div>
              <div style={{fontSize:12,color:"var(--muted)",marginBottom:6}}>{r.detalle}</div>
              <div style={{fontSize:12,marginBottom:8}}>💡 <strong>Qué hacer:</strong> {r.accion}</div>
              <div style={{display:"flex",gap:6}}>
                {est==="pendiente"
                  ?<><button className="btn btn-primary btn-sm" onClick={()=>marcar(r,"hecha")}>✅ Hecha</button><button className="btn btn-secondary btn-sm" onClick={()=>marcar(r,"descartada")}>🚫 Descartar</button></>
                  :<button className="btn btn-secondary btn-sm" onClick={()=>marcar(r,"pendiente")}>↩️ Reabrir</button>}
              </div>
            </div>);
        })}
      <details style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:12,padding:"12px 16px",marginTop:14,fontSize:12}}>
        <summary style={{cursor:"pointer",fontWeight:700,fontSize:13}}>ℹ️ ¿Cómo se generan estas recomendaciones?</summary>
        <div style={{marginTop:10,color:"var(--muted)",lineHeight:1.7}}>
          Se calculan solas para cada mes con las ventas, costos y registros de cada máquina que trabaja. Las que ya resolviste o descartaste no vuelven a salir ese mes; en el mes siguiente se vuelven a evaluar.
          <div>• <strong>Sin ventas / pierde dinero / poco rentable / estrella:</strong> según la calificación de Rentabilidad.</div>
          <div>• <strong>Alquiler alto:</strong> el alquiler es el 25% o más de las ventas.</div>
          <div>• <strong>Ventas suben o bajan:</strong> ventas por día 25% o más distintas frente al mes anterior (desde el día 7 del mes).</div>
          <div>• <strong>Devoluciones:</strong> 3 o más en el mes, o 3% o más de las ventas.</div>
          <div>• <strong>Espirales que no venden:</strong> 3 o más con una venta o ninguna en el mes (desde el día 14).</div>
          <div>• <strong>Abastecimiento:</strong> según lo vendido desde la última recarga (solo mes en curso).</div>
          <div>• <strong>Inversión:</strong> tarda más de 24 meses en recuperarse, o no se recupera.</div>
          <div>• <strong>Datos:</strong> costos estimados, POS casi sin uso o falta la fecha de última recarga.</div>
        </div>
      </details>
    </div>
  );
}

// ─── Contratos POS (Niubiz): tarifas editables que usan la comisión, el alquiler del POS y la conciliación ───
function ContratosPOS({data,save,del}){
  const EFc={nombre:"",proveedor:"Niubiz",idAfiliacion:"",fechaFirma:"",tasaNacional:"3.45",tasaForaneaVisa:"3.99",tasaForaneaMc:"4.13",fijoOperacion:"0.15",alquilerMensual:"63.50",igv:"18",principal:false,activo:true,notas:""};
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [form,setForm]=useState(EFc);
  const [confirmDel,setConfirmDel]=useState(null);
  const contratos=(data.contratosPos||[]).slice().sort((a,b)=>(b.principal?1:0)-(a.principal?1:0)||String(a.nombre).localeCompare(String(b.nombre)));
  const principal=contratos.find(c=>c.principal)||contratos[0];
  const maqsDe=(c)=>(data.maquinas||[]).filter(m=>m.conPos&&(m.contratoPosId?m.contratoPosId===c.id:principal&&principal.id===c.id));
  const abrir=(c)=>{
    setEditando(c||null);
    setForm(c?{nombre:c.nombre||"",proveedor:c.proveedor||"",idAfiliacion:c.idAfiliacion||"",fechaFirma:c.fechaFirma||"",tasaNacional:String(c.tasaNacional??""),tasaForaneaVisa:String(c.tasaForaneaVisa??""),tasaForaneaMc:String(c.tasaForaneaMc??""),fijoOperacion:String(c.fijoOperacion??""),alquilerMensual:String(c.alquilerMensual??""),igv:String(c.igv??18),principal:!!c.principal,activo:c.activo!==false,notas:c.notas||""}:{...EFc,principal:contratos.length===0});
    setModal(true);
  };
  const guardar=async()=>{
    if(!form.nombre.trim()){alert("Ponle un nombre al contrato.");return;}
    const n=(v)=>v===""||v==null?0:+v;
    const id=editando?editando.id:uid();
    const obj={id,nombre:form.nombre.trim(),proveedor:form.proveedor.trim(),idAfiliacion:form.idAfiliacion.trim(),fechaFirma:form.fechaFirma||null,tasaNacional:n(form.tasaNacional),tasaForaneaVisa:n(form.tasaForaneaVisa),tasaForaneaMc:n(form.tasaForaneaMc),fijoOperacion:n(form.fijoOperacion),alquilerMensual:n(form.alquilerMensual),igv:n(form.igv),principal:!!form.principal,activo:!!form.activo,notas:form.notas};
    if(obj.principal)for(const c of contratos){if(c.id!==id&&c.principal)await save("contratosPos",c.id,{...c,principal:false});}
    await save("contratosPos",id,obj);
    notificar("Contrato guardado");setModal(false);setEditando(null);
  };
  const eliminar=async(c)=>{
    if(maqsDe(c).length>0){alert("Este contrato lo usan "+maqsDe(c).length+" máquina(s). Asígnales otro contrato antes de eliminarlo.");return;}
    if(c.principal&&contratos.length>1){alert("Es el contrato principal. Marca otro como principal antes de eliminarlo.");return;}
    await del("contratosPos",c.id);
  };
  const F=(k,v)=>setForm({...form,[k]:v});
  return(
    <div>
      <div className="section">
        <div className="section-header"><h3>Contratos del POS</h3><button className="btn btn-primary btn-sm" onClick={()=>abrir(null)}><Icon name="plus" size={13}/> Nuevo contrato</button></div>
        <div style={{fontSize:12,color:"var(--muted)",lineHeight:1.6,marginBottom:12}}>
          Aquí están las tarifas del contrato con el proveedor del POS. Con estos datos el sistema calcula la comisión por cada venta con tarjeta o QR, el alquiler mensual del POS (en el Dashboard y Rentabilidad) y verifica los cobros en la Conciliación Niubiz. Si el contrato cambia, edítalo aquí. Las tarifas son <strong>sin IGV</strong>.
          El contrato <strong>principal</strong> se usa en todas las máquinas con POS, salvo que a una máquina le asignes otro en Máquinas → Editar.
        </div>
        {contratos.length===0?<div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Aún no hay contratos. Crea el primero con «Nuevo contrato».</div>
        :<div className="table-wrap"><table>
          <thead><tr><th>Contrato</th><th>N° afiliación</th><th>Comisión nacional</th><th>Foránea (VISA / MC)</th><th>Fijo por operación</th><th>Alquiler POS / mes</th><th>IGV</th><th>Máquinas</th><th></th></tr></thead>
          <tbody>{contratos.map(c=>(
            <tr key={c.id} style={{opacity:c.activo===false?.5:1}}>
              <td><strong>{c.nombre}</strong>{c.principal&&<span className="badge green" style={{marginLeft:6}}>Principal</span>}{c.activo===false&&<span className="badge" style={{marginLeft:6}}>Inactivo</span>}<div style={{fontSize:11,color:"var(--muted)"}}>{c.proveedor}{c.fechaFirma?" · firmado "+c.fechaFirma:""}</div></td>
              <td>{c.idAfiliacion||"—"}</td><td>{c.tasaNacional}%</td><td>{c.tasaForaneaVisa}% / {c.tasaForaneaMc}%</td><td>{fmt(c.fijoOperacion)}</td><td>{fmt(c.alquilerMensual)}</td><td>{c.igv}%</td>
              <td>{maqsDe(c).length}</td>
              <td style={{whiteSpace:"nowrap"}}><button className="btn btn-secondary btn-sm" onClick={()=>abrir(c)}><Icon name="edit" size={12}/> Editar</button> <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(c)}><Icon name="trash" size={12}/></button></td>
            </tr>))}</tbody>
        </table></div>}
        {principal&&<div style={{fontSize:12,color:"var(--muted)",marginTop:10,lineHeight:1.6}}>
          Ejemplo con el contrato principal: una venta de S/ 3.00 paga {fmt(3*principal.tasaNacional/100+principal.fijoOperacion)} de comisión ({principal.tasaNacional}% + {fmt(principal.fijoOperacion)}) más IGV, y cada terminal con POS paga {fmt(principal.alquilerMensual*(1+principal.igv/100))} al mes (alquiler {fmt(principal.alquilerMensual)} + IGV).
        </div>}
        {contratos.some(c=>c.notas)&&<div style={{marginTop:12}}>{contratos.filter(c=>c.notas).map(c=><div key={c.id} style={{fontSize:11,color:"var(--muted)",marginBottom:6}}><strong>{c.nombre}:</strong> {c.notas}</div>)}</div>}
      </div>
      {modal&&<div className="modal-overlay"><div className="modal" style={{maxWidth:640,width:"96%",maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}><h3 style={{margin:0}}>{editando?"Editar contrato":"Nuevo contrato"}</h3><CloseBtn onClick={()=>{setModal(false);setEditando(null);}}/></div>
        <div className="form-row">
          <div className="form-group"><label>Nombre del contrato</label><input value={form.nombre} onChange={e=>F("nombre",e.target.value)} placeholder="Ej.: Niubiz – VEND GAMATIC"/></div>
          <div className="form-group"><label>Proveedor</label><input value={form.proveedor} onChange={e=>F("proveedor",e.target.value)}/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>N° de afiliación / oportunidad</label><input value={form.idAfiliacion} onChange={e=>F("idAfiliacion",e.target.value)}/></div>
          <div className="form-group"><label>Fecha de firma</label><input type="date" value={form.fechaFirma||""} onChange={e=>F("fechaFirma",e.target.value)}/></div>
        </div>
        <div style={{fontSize:11,color:"var(--accent)",fontWeight:700,margin:"4px 0 8px"}}>TARIFAS (sin IGV)</div>
        <div className="form-row">
          <div className="form-group"><label>Comisión nacional (%)</label><input type="number" step="0.01" min="0" value={form.tasaNacional} onChange={e=>F("tasaNacional",e.target.value)}/></div>
          <div className="form-group"><label>Fijo por operación (S/)</label><input type="number" step="0.01" min="0" value={form.fijoOperacion} onChange={e=>F("fijoOperacion",e.target.value)}/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Foránea VISA / UPI (%)</label><input type="number" step="0.01" min="0" value={form.tasaForaneaVisa} onChange={e=>F("tasaForaneaVisa",e.target.value)}/></div>
          <div className="form-group"><label>Foránea MC (%)</label><input type="number" step="0.01" min="0" value={form.tasaForaneaMc} onChange={e=>F("tasaForaneaMc",e.target.value)}/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Alquiler mensual por terminal (S/)</label><input type="number" step="0.01" min="0" value={form.alquilerMensual} onChange={e=>F("alquilerMensual",e.target.value)}/></div>
          <div className="form-group"><label>IGV (%)</label><input type="number" step="1" min="0" value={form.igv} onChange={e=>F("igv",e.target.value)}/></div>
        </div>
        <div className="form-group"><label>Notas</label><textarea rows={3} value={form.notas} onChange={e=>F("notas",e.target.value)} style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",background:"#ffffff",border:"1px solid rgba(245,158,11,.3)",borderRadius:8,color:"var(--text)",fontSize:14,fontFamily:"'DM Sans',sans-serif",outline:"none",resize:"vertical"}}/></div>
        <div style={{display:"flex",gap:18,flexWrap:"wrap",fontSize:13,marginBottom:6}}>
          <label style={{display:"flex",gap:6,alignItems:"center"}}><input type="checkbox" checked={form.principal} onChange={e=>F("principal",e.target.checked)}/> Contrato principal (se usa en todas las máquinas con POS)</label>
          <label style={{display:"flex",gap:6,alignItems:"center"}}><input type="checkbox" checked={form.activo} onChange={e=>F("activo",e.target.checked)}/> Vigente</label>
        </div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button><button className="btn btn-primary" onClick={guardar}>Guardar</button></div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto={'¿Eliminar el contrato "'+confirmDel.nombre+'"?'} onConfirm={()=>{eliminar(confirmDel);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── Conciliación Niubiz: compara el reporte «Mis depósitos» de Niubiz con las ventas con POS del sistema ───
let _xlsxPromesa=null;
function cargarXLSX(){
  if(window.XLSX)return Promise.resolve(window.XLSX);
  if(_xlsxPromesa)return _xlsxPromesa;
  _xlsxPromesa=new Promise((ok,fail)=>{
    const s=document.createElement("script");
    s.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
    s.onload=()=>window.XLSX?ok(window.XLSX):fail(new Error("No se pudo cargar el lector de Excel"));
    s.onerror=()=>{_xlsxPromesa=null;fail(new Error("No se pudo cargar el lector de Excel (revisa tu internet)"));};
    document.head.appendChild(s);
  });
  return _xlsxPromesa;
}
// Lee el reporte de Niubiz (xlsx/csv) y devuelve {ops, cargos, periodo}
async function leerReporteNiubiz(file){
  const X=await cargarXLSX();
  const wb=X.read(await file.arrayBuffer(),{type:"array"});
  // Se comparan los títulos sin tildes, mayúsculas, espacios ni vocales, para que no falle si Niubiz cambia un detalle del formato o el archivo trae mal las tildes
  const sk=(c)=>String(c==null?"":c).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"").replace(/[aeiou]/g,"");
  const KFH=sk("Fecha y Hora de Operación");
  let filas=[],hi=-1;
  for(const nombre of wb.SheetNames){
    const f=X.utils.sheet_to_json(wb.Sheets[nombre],{header:1,raw:true,defval:""});
    const h=f.findIndex(r=>r.some(c=>sk(c)===KFH));
    if(h>=0){filas=f;hi=h;break;}
    if(!filas.length)filas=f;
  }
  if(hi<0){
    const primera=(filas.find(r=>r.some(c=>String(c).trim()))||[]).map(c=>String(c).trim()).filter(Boolean).slice(0,6).join(" | ");
    throw new Error("No parece un reporte «Mis depósitos» de Niubiz (no encontré la columna «Fecha y Hora de Operación»)."+(primera?" Lo primero que trae el archivo es: "+primera:" El archivo parece vacío."));
  }
  const cab=filas[hi].map(c=>sk(c));
  const col=(n)=>cab.indexOf(sk(n));
  const isoDMY=(t)=>{const m=String(t||"").match(/(\d{2})[-/](\d{2})[-/](\d{4})/);return m?m[3]+"-"+m[2]+"-"+m[1]:"";};
  const I={idop:col("ID Operación"),com:col("Cód. Comercio"),fh:col("Fecha y Hora de Operación"),dep:col("Fecha de depósito"),tipo:col("Tipo de Operación"),tarj:col("Tarjeta"),ttar:col("Tipo de Tarjeta"),orig:col("Origen Tarjeta"),marca:col("Marca de Tarjeta"),imp:col("Importe de Operación"),ctot:col("Comisión Total"),cnb:col("Comisión Niubiz"),igv:col("IGV"),sum:col("Suma Depositada"),term:col("N° Serie Terminal"),aut:col("Código Autorización"),nombre:col("Nombre Comercial")};
  ["com","fh","tipo","imp","ctot","sum"].forEach(k=>{if(I[k]<0)throw new Error("Falta una columna esperada en el reporte de Niubiz.");});
  const num=(v)=>{const n=parseFloat(String(v).replace(",","."));return isNaN(n)?0:n;};
  const ops=[],cargos=[];
  filas.slice(hi+1).forEach((f,i)=>{
    const tipo=String(f[I.tipo]||"").trim();if(!tipo)return;
    const fh=String(f[I.fh]||"").trim();const m=fh.match(/^(\d{2})[-/](\d{2})[-/](\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/);
    const fecha=m?m[3]+"-"+m[2]+"-"+m[1]:"";const hora=m&&m[4]?m[4]+":"+m[5]:"";
    const r={item:i+1,comercio:String(f[I.com]||"").trim(),fecha,hora,tipo,tarjeta:String(f[I.tarj]||"").trim(),tipoTarjeta:String(f[I.ttar]||"").trim(),origen:String(f[I.orig]||"").trim().toUpperCase(),marca:String(f[I.marca]||"").trim(),
      importe:num(f[I.imp]),comision:-num(f[I.ctot]),igv:-num(f[I.igv]),depositado:num(f[I.sum]),terminal:String(f[I.term]||"").replace(/\.0$/,""),aut:String(f[I.aut]||"").trim(),fechaDep:isoDMY(f[I.dep]),idOp:String(f[I.idop]||"").trim()};
    if(/^venta/i.test(tipo))ops.push(r);else cargos.push(r);
  });
  const hdr=(k)=>{const f=filas.slice(0,hi).find(x=>String(x[0]).startsWith(k));return f?String(f[1]):"";};
  const desde=isoDMY(hdr("Fecha de abono desde")),hasta=isoDMY(hdr("Fecha de abono hasta"));
  const fa=new Set([...ops,...cargos].map(x=>x.fechaDep).filter(Boolean));
  if(desde&&hasta&&desde<=hasta){let d=desde,guard=0;while(d<=hasta&&guard++<400){fa.add(d);d=sumarDias(d,1);}}
  return{ops,cargos,periodo:{desde,hasta},fechasAbono:[...fa].sort()};
}
function CostoPosProductos({data}){
  const [mes,setMes]=useState(mesActual());
  const [objetivo,setObjetivo]=useState(40);
  const [solo,setSolo]=useState("todos");
  const ini=mes+"-01",fin=mes+"-"+String(new Date(+mes.slice(0,4),+mes.slice(5,7),0).getDate()).padStart(2,"0");
  const pos=useComisionesPOS(data,ini,fin);
  const factor={};// por máquina: comisión POS (con IGV) ÷ venta total registrada en Atento
  Object.entries(pos).forEach(([id,r])=>{const tot=r.bruto+r.efectivo;factor[id]=tot>0?r.comision/tot:0;});
  const prods={};(data.productos||[]).forEach(p=>{prods[p.id]=p;});
  const filas=useMemo(()=>{
    const g={};
    (data.ventas||[]).filter(v=>String(v.fecha||"").slice(0,7)===mes).forEach(v=>{
      const k=v.productoId||("n:"+v.productoNombre);
      const r=(g[k]=g[k]||{id:v.productoId,nombre:(prods[v.productoId]?.nombre)||v.productoNombre||"(sin nombre)",uds:0,ing:0,pos:0});
      r.uds+=+v.cantidad||0;r.ing+=+v.ingreso||0;r.pos+=(+v.ingreso||0)*(factor[v.maquinaId]||0);
    });
    return Object.values(g).filter(r=>r.uds>0).map(r=>{
      const p=prods[r.id];const costo=+(p?.costo)||0;
      const precio=r.ing/r.uds,costoPos=r.pos/r.uds,rPos=r.ing>0?r.pos/r.ing:0;
      const mgBruto=precio>0?(precio-costo)/precio*100:0;
      const mgNeto=precio>0?(precio-costo-costoPos)/precio*100:0;
      const den=1-rPos-objetivo/100;
      const sug=costo>0&&den>0.05?Math.ceil(costo/den*10)/10:null;
      return{...r,costo,precio,costoPos,rPos:rPos*100,mgBruto,mgNeto,utilTot:r.ing-costo*r.uds-r.pos,sug,sube:sug&&precio>0?(sug/precio-1)*100:0,sinCosto:!costo};
    }).sort((a,b)=>b.ing-a.ing);
  },[data.ventas,data.productos,mes,objetivo,JSON.stringify(factor)]);
  const lista=filas.filter(f=>solo==="todos"||(solo==="subir"&&!f.sinCosto&&f.mgNeto<objetivo)||(solo==="perdida"&&!f.sinCosto&&f.mgNeto<=0));
  const T=filas.reduce((a,f)=>({ing:a.ing+f.ing,pos:a.pos+f.pos,cost:a.cost+f.costo*f.uds}),{ing:0,pos:0,cost:0});
  const nSubir=filas.filter(f=>!f.sinCosto&&f.mgNeto<objetivo).length;
  const exportar=()=>descargarCSV("costo_pos_productos_"+mes+".csv",[["Producto","Unidades","Ventas","Precio prom.","Costo","Costo POS por unidad","% POS","Margen sin POS %","Margen con POS %","Precio sugerido","Subida %"],...filas.map(f=>[f.nombre,f.uds,f.ing.toFixed(2),f.precio.toFixed(2),f.costo.toFixed(2),f.costoPos.toFixed(2),f.rPos.toFixed(1),f.mgBruto.toFixed(1),f.mgNeto.toFixed(1),f.sug?f.sug.toFixed(2):"",f.sug?f.sube.toFixed(1):""])]);
  return(
    <div>
      <div className="section">
        <div className="section-header"><h3>Costo del POS por producto</h3></div>
        <div style={{fontSize:12,color:"var(--muted)",lineHeight:1.6,marginBottom:12}}>
          Reparte la comisión real del POS (porcentaje + S/ fijo + IGV) de cada máquina entre los productos que vendió, según lo que cada uno facturó. Así ves el margen <strong>después</strong> de pagar el POS y cuánto subir el precio para llegar a tu margen objetivo. Solo cuenta las máquinas con POS y los días con reporte de Atento.
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
          <input type="month" value={mes} onChange={e=>setMes(e.target.value)}/>
          <label style={{fontSize:12}}>Margen objetivo <input type="number" value={objetivo} onChange={e=>setObjetivo(+e.target.value||0)} style={{width:60}}/> %</label>
          <button className={"btn btn-sm "+(solo==="todos"?"btn-primary":"btn-secondary")} onClick={()=>setSolo("todos")}>Todos ({filas.length})</button>
          <button className={"btn btn-sm "+(solo==="subir"?"btn-primary":"btn-secondary")} onClick={()=>setSolo("subir")}>Bajo el objetivo ({nSubir})</button>
          <button className={"btn btn-sm "+(solo==="perdida"?"btn-primary":"btn-secondary")} onClick={()=>setSolo("perdida")}>Pierden dinero</button>
          <button className="btn btn-sm btn-secondary" onClick={exportar}>⬇️ Excel (CSV)</button>
        </div>
      </div>
      <div className="cards">
        <div className="card"><div className="card-label">Ventas del mes</div><div className="card-value">{fmt(T.ing)}</div><div className="card-sub">{filas.length} productos</div></div>
        <div className="card"><div className="card-label">Costo POS repartido</div><div className="card-value red">{fmt(T.pos)}</div><div className="card-sub">{T.ing>0?(T.pos/T.ing*100).toFixed(1):0}% de las ventas</div></div>
        <div className="card"><div className="card-label">Margen sin POS</div><div className="card-value">{T.ing>0?((T.ing-T.cost)/T.ing*100).toFixed(1):0}%</div></div>
        <div className="card"><div className="card-label">Margen con POS</div><div className="card-value amber">{T.ing>0?((T.ing-T.cost-T.pos)/T.ing*100).toFixed(1):0}%</div></div>
      </div>
      <div className="section"><div className="table-wrap"><table>
        <thead><tr><th>Producto</th><th>Uds</th><th>Precio prom.</th><th>Costo</th><th>POS por unidad</th><th>% POS</th><th>Margen sin POS</th><th>Margen con POS</th><th>Precio sugerido</th></tr></thead>
        <tbody>
          {lista.length===0&&<tr><td colSpan={9} style={{padding:24,textAlign:"center",color:"var(--muted)"}}>Sin ventas en este mes (o ninguna cumple el filtro).</td></tr>}
          {lista.map(f=><tr key={f.id||f.nombre}>
            <td><strong>{f.nombre}</strong></td><td>{f.uds}</td><td>{fmt(f.precio)}</td><td>{f.sinCosto?<span className="badge amber">sin costo</span>:fmt(f.costo)}</td>
            <td style={{color:"var(--red)"}}>{fmt(f.costoPos)}</td><td>{f.rPos.toFixed(1)}%</td>
            <td>{f.sinCosto?"—":f.mgBruto.toFixed(1)+"%"}</td>
            <td style={{color:f.sinCosto?"inherit":f.mgNeto<=0?"var(--red)":f.mgNeto<objetivo?"var(--amber)":"var(--green)",fontWeight:600}}>{f.sinCosto?"—":f.mgNeto.toFixed(1)+"%"}</td>
            <td>{f.sinCosto||!f.sug?"—":f.mgNeto>=objetivo?<span style={{color:"var(--green)"}}>✓ OK</span>:<span><strong>{fmt(f.sug)}</strong> <span style={{fontSize:11,color:"var(--muted)"}}>(+{f.sube.toFixed(0)}%)</span></span>}</td>
          </tr>)}
        </tbody>
      </table></div>
      <div style={{fontSize:11,color:"var(--muted)",marginTop:8,lineHeight:1.6}}>El precio sugerido es aproximado: asume que el costo del POS sigue siendo el mismo porcentaje del precio. Los productos baratos salen más castigados por el S/ 0.15 fijo.</div></div>
    </div>
  );
}
const diasMes=(k)=>new Date(+k.slice(0,4),+k.slice(5,7),0).getDate();
const MESES_L=["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Setiembre","Octubre","Noviembre","Diciembre"];
function FlujoCaja({data,save,del,sesionUsuario=null}){
  const hoy=ahoraLocal().fecha;
  const [anio,setAnio]=useState(hoy.slice(0,4));
  const [abierto,setAbierto]=useState(hoy.slice(0,7));
  const [incIni,setIncIni]=useState(false);
  const [modoC,setModoC]=useState("lotes");
  const [saldo0,setSaldo0]=useState(()=>{try{return localStorage.getItem("gamatic_saldo0")||"";}catch(_){return "";}});
  const [pago,setPago]=useState({fecha:hoy,proveedorId:"",monto:"",nota:""});
  const t=tarifaPOS(null);
  const maqs=data.maquinas||[];
  const maqIds=new Set(maqs.map(m=>m.id));
  const prov=data.proveedores||[];
  const credito=new Set(prov.filter(p=>p.credito).map(p=>p.id));
  const costoProd={};(data.productos||[]).forEach(p=>{costoProd[p.id]=+p.costo||0;});
  const fijo={
    alq:maqs.reduce((a,m)=>a+(+m.alquiler||0),0),
    pos:maqs.reduce((a,m)=>a+mensualidadPOS(m),0),
    sue:(data.usuarios||[]).filter(u=>u.activo!==false&&+u.sueldo>0).reduce((a,u)=>a+(+u.sueldo||0),0),
  };
  const sinFechaInv=maqs.filter(m=>(+m.costoInversion||0)+(+m.pagoPos||0)+(+m.pagoTelemetria||0)>0&&!m.fechaInversion);
  const totSinFecha=sinFechaInv.reduce((a,m)=>a+inversionTotal(m),0);
  // Créditos bancarios: son de toda la empresa, así que solo se ven con «Todas las zonas» y para el administrador
  const verCred=!data.zonaActual&&sesionUsuario?.rol==="admin";
  const R=useMemo(()=>{
    const M={};let futuras=0;
    const nuevo=()=>({ef:0,elec:0,cob:0,caf:0,cred:0,compras:0,pagoProv:0,gastos:0,dev:0,inv:0,comi:0,alq:0,pos:0,sue:0,cuo:0});
    const sem=(f)=>{const k=String(f||"").slice(0,7);if(k.length<7)return null;const w=Math.min(3,Math.floor((+String(f).slice(8,10)-1)/7));M[k]=M[k]||[nuevo(),nuevo(),nuevo(),nuevo()];return M[k][w];};
    const dentro=(f)=>f&&f<=hoy;
    (data.ventasAtento||[]).forEach(v=>{if(!maqIds.has(v.maquinaId)||!dentro(v.fecha))return;const x=sem(v.fecha);if(!x)return;
      const ye=+v.ingresoYape||0,tj=+v.ingresoTarjeta||0;
      x.ef+=+v.ingresoEfectivo||0;x.elec+=ye+tj;
      x.comi+=((ye+tj)*t.tasa/100+((+v.pagoYape||0)+(+v.pagoTarjeta||0))*t.fijo)*(1+t.igv/100);});
    (data.cobranzas||[]).forEach(c=>{if(!dentro(c.fecha))return;const x=sem(c.fecha);if(x)x.cob+=+c.monto||0;});
    (data.ventasCafeteras||[]).forEach(c=>{if(!dentro(c.fecha))return;const x=sem(c.fecha);if(x)x.caf+=+c.totalIngreso||0;});
    (data.lotes||[]).forEach(l=>{
      if(modoC==="pagos")return;if(l.inicial&&!incIni)return;if(credito.has(l.proveedorId))return;
      if(!l.fechaIngreso)return;if(l.fechaIngreso>hoy){futuras++;return;}
      const x=sem(l.fechaIngreso);if(x)x.compras+=(+l.cantidadInicial||0)*((+l.costoUnitario>0?+l.costoUnitario:costoProd[l.productoId])||0);});
    (data.pagosProveedor||[]).forEach(p=>{const x=sem(p.fecha);if(x)x.pagoProv+=+p.monto||0;});
    const realCat={}; // categorías con montos reales registrados en cada mes: reemplazan al cálculo aproximado
    const LINEA={"Sueldos":"sue","Alquiler de locales":"alq","POS, SIM y telemetría":"pos"};
    (data.gastos||[]).forEach(g=>{
      if(!dentro(g.fecha))return;const x=sem(g.fecha);if(!x)return;
      const cat=g.categoria||"Otros",monto=+g.monto||0,k=String(g.fecha).slice(0,7);
      if(cat==="Proveedor (mercadería)"){if(modoC==="pagos"||credito.has(g.proveedorId))x.pagoProv+=monto;return;}
      if(LINEA[cat]){x[LINEA[cat]]+=monto;(realCat[k]=realCat[k]||new Set()).add(cat);return;}
      x.gastos+=monto;
    });
    (data.devolucionesClientes||[]).forEach(d=>{if(!dentro(d.fecha))return;const x=sem(d.fecha);if(x)x.dev+=+d.monto||0;});
    maqs.forEach(m=>{if(!m.fechaInversion||m.fechaInversion>hoy)return;const x=sem(m.fechaInversion);if(x)x.inv+=inversionTotal(m);});
    if(verCred){
      (data.creditos||[]).forEach(c=>{if(!(+c.montoPrestado>0)||!c.fechaDesembolso||c.fechaDesembolso>hoy)return;const x=sem(c.fechaDesembolso);if(x)x.cred+=+c.montoPrestado;});
      (data.creditosCuotas||[]).forEach(q=>{if(!q.pagada||!q.fechaPago||q.fechaPago>hoy)return;const x=sem(q.fechaPago);if(x)x.cuo+=(+q.montoPagado||0);});
    }
    const claves=Object.keys(M).sort();
    if(!claves.length)return{meses:[],futuras};
    // costos fijos mensuales: desde el primer mes con movimientos hasta el mes actual
    let k=claves[0];const fin=hoy.slice(0,7);let guard=0;
    while(k<=fin&&guard++<120){
      M[k]=M[k]||[nuevo(),nuevo(),nuevo(),nuevo()];
      const dim=diasMes(k);const dias=[7,7,7,dim-21];
      const rc=realCat[k]||new Set();
      M[k].forEach((x,i)=>{const p=dias[i]/dim;if(!rc.has("Alquiler de locales"))x.alq+=fijo.alq*p;if(!rc.has("POS, SIM y telemetría"))x.pos+=fijo.pos*p;if(!rc.has("Sueldos"))x.sue+=fijo.sue*p;});
      const y=+k.slice(0,4),mm=+k.slice(5,7);k=mm===12?(y+1)+"-01":y+"-"+String(mm+1).padStart(2,"0");
    }
    const ent=(x)=>x.ef+x.elec+x.cob+x.caf+x.cred;
    const sal=(x)=>x.compras+x.pagoProv+x.gastos+x.dev+x.inv+x.comi+x.alq+x.pos+x.sue+x.cuo;
    let run=+saldo0||0;
    const meses=Object.keys(M).sort().map(k=>{
      const semanas=M[k].map(x=>({...x,ent:ent(x),sal:sal(x),neto:ent(x)-sal(x)}));
      const tot=nuevo();semanas.forEach(x=>Object.keys(tot).forEach(c=>{tot[c]+=x[c];}));
      const e=ent(tot),sa=sal(tot);run+=e-sa;
      return{k,semanas,tot,ent:e,sal:sa,neto:e-sa,saldo:run};
    });
    return{meses,futuras};
  },[data.ventasAtento,data.cobranzas,data.ventasCafeteras,data.lotes,data.pagosProveedor,data.gastos,data.devolucionesClientes,data.maquinas,data.usuarios,data.productos,data.proveedores,data.creditos,data.creditosCuotas,verCred,incIni,modoC,saldo0,hoy,t.tasa,t.fijo,t.igv]);
  const anios=[...new Set([hoy.slice(0,4),...R.meses.map(m=>m.k.slice(0,4))])].sort();
  const vis=R.meses.filter(m=>m.k.startsWith(anio));
  const T=vis.reduce((a,m)=>({e:a.e+m.ent,s:a.s+m.sal}),{e:0,s:0});
  const saldoAct=R.meses.length?R.meses[R.meses.length-1].saldo:(+saldo0||0);
  const colorN=(v)=>({color:v<-0.005?"var(--red)":"var(--green)",fontWeight:700});
  const guardarSaldo=(v)=>{setSaldo0(v);try{localStorage.setItem("gamatic_saldo0",v);}catch(_){/* nada */}};
  const LINEAS=[
    ["Entradas",null],["ef","Ventas en efectivo"],["elec","Ventas con tarjeta, Yape y QR"],["cob","Cobranzas (máquinas sin POS)"],["caf","Cafeteras"],...(verCred?[["cred","Créditos bancarios recibidos (desembolsos)"]]:[]),
    ["Salidas",null],["compras","Compras de mercadería"],["pagoProv","Pagos a proveedores"],["comi","Comisión del POS (estimada)"],["pos","Alquiler de POS y SIM"],["alq","Alquiler de los lugares"],["sue","Sueldos"],["gastos","Otras salidas (combustible, servicios…)"],["dev","Devoluciones a clientes"],["inv","Inversión (máquinas, POS, telemetría)"],...(verCred?[["cuo","Cuotas de créditos bancarios pagadas"]]:[]),
  ];
  const registrarPago=async()=>{
    const p=prov.find(x=>x.id===pago.proveedorId);
    if(!p){alert("Elige el proveedor.");return;}
    if(!(+pago.monto>0)){alert("Pon el monto del pago.");return;}
    const id=uid();
    await save("pagosProveedor",id,{id,fecha:pago.fecha||hoy,proveedorId:p.id,proveedorNombre:p.nombre,monto:+pago.monto,nota:pago.nota.trim(),usuarioNombre:sesionUsuario?.nombre||""});
    setPago({fecha:hoy,proveedorId:pago.proveedorId,monto:"",nota:""});notificar("Pago registrado");
  };
  const pagosOrd=(data.pagosProveedor||[]).slice().sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha)));
  return(
    <div>
      <div className="section">
        <div className="section-header"><h3>Flujo de caja</h3></div>
        <div style={{fontSize:12,color:"var(--muted)",lineHeight:1.6,marginBottom:12}}>Muestra la plata que entra y la que sale cada mes (y semana por semana). Las compras de mercadería salen el día que registras el lote. Los costos fijos (alquileres, POS, SIM y sueldos) se reparten por días.</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:12,alignItems:"end"}}>
          <div className="form-group" style={{margin:0}}><label>Año</label><select value={anio} onChange={e=>setAnio(e.target.value)}>{anios.map(a=><option key={a} value={a}>{a}</option>)}</select></div>
          <div className="form-group" style={{margin:0}}><label>Saldo inicial de caja (S/)</label><input type="number" value={saldo0} onChange={e=>guardarSaldo(e.target.value)} placeholder="0"/></div>
          <div className="form-group" style={{margin:0}}><label>Mercadería sale según</label><select value={modoC} onChange={e=>setModoC(e.target.value)}><option value="lotes">Lotes registrados</option><option value="pagos">Pagos que registré</option></select></div>
          <label style={{fontSize:13,display:"flex",gap:8,alignItems:"center",padding:"10px 0",cursor:"pointer"}}><input type="checkbox" checked={incIni} onChange={e=>setIncIni(e.target.checked)} style={{width:16,height:16}}/> Contar el stock inicial como compra</label>
        </div>
      </div>
      <div className="cards">
        <div className="card"><div className="card-label">Entradas {anio}</div><div className="card-value green">{fmt(T.e)}</div></div>
        <div className="card"><div className="card-label">Salidas {anio}</div><div className="card-value red">{fmt(T.s)}</div></div>
        <div className="card"><div className="card-label">Flujo neto {anio}</div><div className="card-value" style={colorN(T.e-T.s)}>{fmt(T.e-T.s)}</div></div>
        <div className="card"><div className="card-label">Saldo acumulado hoy</div><div className="card-value" style={colorN(saldoAct)}>{fmt(saldoAct)}</div><div className="card-sub">desde el primer movimiento</div></div>
      </div>
      <div className="section"><div className="table-wrap"><table>
        <thead><tr><th>Mes</th><th>Entradas</th><th>Salidas</th><th>Flujo neto</th><th>Saldo acumulado</th></tr></thead>
        <tbody>
          {vis.length===0&&<tr><td colSpan={5} style={{padding:24,textAlign:"center",color:"var(--muted)"}}>Sin movimientos en {anio}.</td></tr>}
          {vis.map(m=>(<Fragment key={m.k}>
            <tr onClick={()=>setAbierto(abierto===m.k?"":m.k)} style={{cursor:"pointer",background:abierto===m.k?"rgba(245,158,11,.08)":"transparent"}}>
              <td><strong>{abierto===m.k?"▾":"▸"} {MESES_L[+m.k.slice(5,7)-1]}</strong></td>
              <td style={{color:"var(--green)"}}>{fmt(m.ent)}</td><td style={{color:"var(--red)"}}>{fmt(m.sal)}</td>
              <td style={colorN(m.neto)}>{fmt(m.neto)}</td><td style={colorN(m.saldo)}>{fmt(m.saldo)}</td>
            </tr>
            {abierto===m.k&&<tr><td colSpan={5} style={{padding:0,background:"rgba(0,0,0,.02)"}}>
              <table style={{width:"100%",fontSize:12}}>
                <thead><tr><th style={{textAlign:"left"}}>Concepto</th>{["Sem 1 (1-7)","Sem 2 (8-14)","Sem 3 (15-21)","Sem 4 (22-fin)"].map(h=><th key={h}>{h}</th>)}<th>Total del mes</th></tr></thead>
                <tbody>
                  {LINEAS.map(([c,lbl])=>lbl===null
                    ?<tr key={c}><td colSpan={6} style={{fontWeight:800,color:"var(--accent)",fontSize:10,textTransform:"uppercase",paddingTop:8}}>{c}</td></tr>
                    :(m.tot[c]>0.004||c==="ef")&&<tr key={c}><td>{lbl}</td>{m.semanas.map((x,i)=><td key={i}>{x[c]>0.004?fmt(x[c]):"—"}</td>)}<td><strong>{fmt(m.tot[c])}</strong></td></tr>)}
                  <tr style={{borderTop:"2px solid var(--border)"}}><td><strong>Flujo neto</strong></td>{m.semanas.map((x,i)=><td key={i} style={colorN(x.neto)}>{fmt(x.neto)}</td>)}<td style={colorN(m.neto)}>{fmt(m.neto)}</td></tr>
                </tbody>
              </table>
            </td></tr>}
          </Fragment>))}
        </tbody>
      </table></div>
      <div style={{fontSize:11,color:"var(--muted)",marginTop:8,lineHeight:1.7}}>
        {totSinFecha>0&&<div style={{color:"var(--amber)"}}>⚠️ {sinFechaInv.length} máquina(s) tienen inversión (S/ {totSinFecha.toFixed(2)}) pero no tienen fecha de compra, por eso no aparecen. Ponle la fecha en Máquinas → Editar.</div>}
        {R.futuras>0&&<div style={{color:"var(--amber)"}}>⚠️ {R.futuras} lote(s) tienen una fecha futura (revisa la fecha en Lotes) y no se cuentan.</div>}
        <div>La comisión del POS es una estimación con la tarifa del contrato principal. No incluye repuestos porque no tienen fecha de compra. El efectivo se cuenta el día de la venta, aunque lo recojas después.</div>
      </div></div>
      <div className="section">
        <div className="section-header"><h3>Proveedores a crédito</h3></div>
        <div style={{fontSize:12,color:"var(--muted)",marginBottom:8}}>Marca a los proveedores a los que pagas por abonos. Sus compras no salen de caja al comprar: salen cuando registras cada pago abajo.</div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {prov.length===0&&<span style={{fontSize:12,color:"var(--muted)"}}>Aún no hay proveedores.</span>}
          {prov.map(p=><label key={p.id} style={{display:"flex",gap:6,alignItems:"center",fontSize:12,padding:"5px 10px",border:"1px solid var(--border)",borderRadius:8,cursor:"pointer",background:p.credito?"rgba(245,158,11,.12)":"transparent"}}><input type="checkbox" checked={!!p.credito} onChange={()=>save("proveedores",p.id,{...p,credito:!p.credito})}/>{p.nombre}</label>)}
        </div>
      </div>
      <div className="section">
        <div style={{fontSize:12,color:"var(--muted)",lineHeight:1.7}}>💸 Los pagos a proveedores, sueldos, alquileres, combustible y demás salidas se registran en <strong>Ventas y cobros → Salidas de efectivo</strong>. Cuando registras sueldos, alquileres o POS/SIM reales de un mes, el flujo usa esos montos en lugar del cálculo aproximado.</div>
      </div>
    </div>
  );
}
function AlertasControl({data}){
  const hoy=ahoraLocal().fecha;
  const t=tarifaPOS(null);
  const mas=(f,n)=>sumarDias(f,n);
  const A=[];
  const fm=(n)=>"S/ "+(+n||0).toFixed(2);
  const maqs=data.maquinas||[];
  // 1. Depósitos del POS por confirmar
  const posIds=new Set(maqs.filter(m=>m.conPos).map(m=>m.id));
  const dias={};
  (data.ventasAtento||[]).forEach(v=>{if(!posIds.has(v.maquinaId)||!v.fecha||v.fecha>hoy)return;
    const ye=+v.ingresoYape||0,tj=+v.ingresoTarjeta||0;const x=(dias[v.fecha]=dias[v.fecha]||0);
    dias[v.fecha]=x+(ye+tj)-((ye+tj)*t.tasa/100+((+v.pagoYape||0)+(+v.pagoTarjeta||0))*t.fijo)*(1+t.igv/100);});
  const recib=(f)=>(data.depositosPos||[]).filter(r=>r.fecha===f).reduce((a,r)=>a+(+r.monto||0),0);
  const regs=(data.depositosPos||[]).map(r=>r.fecha).sort();
  if(Object.keys(dias).length){
    if(!regs.length){
      const fs=Object.keys(dias).sort();const tot=fs.reduce((a,f)=>a+dias[f],0);
      A.push({n:1,t:"Depósitos de Niubiz sin confirmar",d:"Aún no confirmaste ningún depósito. Según tus ventas, el POS debió depositarte unos "+fm(tot)+" (desde el "+fechaDMY(fs[0])+"). Entra a POS → Depósito POS y confirma lo que ya llegó."});
    }else{
      const venc=Object.keys(dias).filter(f=>f>=regs[0]&&f<=mas(hoy,-3)&&dias[f]-recib(f)>1).sort();
      if(venc.length)A.push({n:1,t:"Depósitos de Niubiz pendientes de más de 3 días",d:venc.length+" día(s) sin confirmar completo, el más antiguo del "+fechaDMY(venc[0])+". Falta confirmar unos "+fm(venc.reduce((a,f)=>a+dias[f]-recib(f),0))+"."});
    }
  }
  // 2. Productos a pérdida
  const perd=(data.productos||[]).filter(p=>+p.costo>0&&+p.precioVenta>0&&+p.precioVenta<+p.costo);
  if(perd.length)A.push({n:1,t:perd.length+" producto(s) se venden a pérdida",d:perd.slice(0,6).map(p=>p.nombre+" (costo "+fm(p.costo)+", venta "+fm(p.precioVenta)+")").join(" · ")+(perd.length>6?" …":"")});
  // 3. Máquinas sin ventas
  const ult={};(data.ventasAtento||[]).forEach(v=>{if(!ult[v.maquinaId]||v.fecha>ult[v.maquinaId])ult[v.maquinaId]=v.fecha;});
  const sinVenta=maqs.filter(m=>m.conPos&&ult[m.id]&&ult[m.id]<mas(hoy,-2));
  if(sinVenta.length)A.push({n:2,t:sinVenta.length+" máquina(s) sin ventas importadas hace 3 días o más",d:sinVenta.map(m=>m.nombre+" (última: "+fechaDMY(ult[m.id])+")").join(" · ")+". Puede ser que falte importar el reporte de Atento o que la máquina esté parada."});
  // 4. Vencimientos
  const venc30=(data.lotes||[]).filter(l=>(+l.cantidadActual||0)>0&&l.fechaVencimiento&&l.fechaVencimiento<=mas(hoy,30));
  if(venc30.length){const ya=venc30.filter(l=>l.fechaVencimiento<hoy);A.push({n:ya.length?1:2,t:venc30.length+" lote(s) vencidos o por vencer en 30 días",d:(ya.length?ya.length+" ya vencido(s). ":"")+venc30.reduce((a,l)=>a+(+l.cantidadActual||0),0)+" unidades en total. Revisa Productos y stock → Lotes."});}
  // 5. Saldo con proveedores a crédito
  const deudas=(data.proveedores||[]).filter(p=>p.credito).map(p=>{
    const comp=(data.lotes||[]).filter(l=>l.proveedorId===p.id&&!l.inicial).reduce((a,l)=>a+(+l.cantidadInicial||0)*(+l.costoUnitario||0),0);
    const pag=(data.gastos||[]).filter(g=>g.proveedorId===p.id).reduce((a,g)=>a+(+g.monto||0),0)+(data.pagosProveedor||[]).filter(g=>g.proveedorId===p.id).reduce((a,g)=>a+(+g.monto||0),0);
    return{p,saldo:comp-pag};}).filter(x=>x.saldo>50);
  if(deudas.length)A.push({n:2,t:"Saldo por pagar a proveedores a crédito",d:deudas.map(x=>x.p.nombre+": "+fm(x.saldo)).join(" · ")});
  // 6. Faltantes de efectivo en cobranzas (últimos 30 días)
  let falt=0,nF=0;
  (data.cobranzas||[]).filter(c=>c.fecha>=mas(hoy,-30)).forEach(c=>{
    const prev=(data.cobranzas||[]).filter(x=>x.maquinaId===c.maquinaId&&x.id!==c.id&&x.fecha<c.fecha).map(x=>x.fecha).sort();if(!prev.length)return;
    const fl=(data.ventasAtento||[]).filter(v=>v.maquinaId===c.maquinaId);if(!fl.length)return;
    const e=fl.filter(v=>v.fecha>prev[prev.length-1]&&v.fecha<=c.fecha).reduce((a,v)=>a+(+v.ingresoEfectivo||0),0);
    const d=(+c.monto||0)-e;if(d<-2){falt+=d;nF++;}});
  if(nF)A.push({n:1,t:"Faltante de efectivo en "+nF+" recojo(s) de los últimos 30 días",d:"Se recogió "+fm(-falt)+" menos de lo que decían las ventas en efectivo de Atento. Revisa Cobranzas."});
  // 7. Presupuesto
  const mesK=hoy.slice(0,7);const gastoCat={};(data.gastos||[]).filter(g=>g.fecha?.startsWith(mesK)).forEach(g=>{const c=g.categoria||"Otros";gastoCat[c]=(gastoCat[c]||0)+(+g.monto||0);});
  (data.presupuestos||[]).filter(p=>+p.monto>0).forEach(p=>{const g=gastoCat[p.categoria]||0;const pc=g/p.monto*100;
    if(pc>100)A.push({n:1,t:"Te pasaste del presupuesto de «"+p.categoria+"»",d:"Gastado "+fm(g)+" de "+fm(p.monto)+" este mes ("+pc.toFixed(0)+"%)."});
    else if(pc>=80)A.push({n:2,t:"«"+p.categoria+"» llegó al "+pc.toFixed(0)+"% del presupuesto",d:"Gastado "+fm(g)+" de "+fm(p.monto)+" este mes."});});
  // 8. Datos con fecha rara
  const fut=[...(data.gastos||[]).filter(g=>g.fecha>hoy).map(g=>"salida «"+(g.proveedorNombre||g.descripcion)+"» del "+fechaDMY(g.fecha)),...(data.lotes||[]).filter(l=>l.fechaIngreso>hoy).slice(0,3).map(l=>"lote del "+fechaDMY(l.fechaIngreso))];
  if(fut.length)A.push({n:2,t:"Registros con fecha futura",d:fut.slice(0,5).join(" · ")+". Probablemente un error de digitación: corrígelo para que los reportes salgan bien."});
  // 10. Cuotas de créditos bancarios (solo las ve el administrador: esta pantalla es de admin)
  cuotasEnAlerta(data,7).forEach(q=>{const nom=(q.credito?.nombre||"Crédito")+" · cuota "+q.nro;
    if(q.dias<0)A.push({n:1,t:"Cuota de crédito vencida: "+nom,d:fm(q.monto)+" venció el "+fechaDMY(q.fechaVenc)+" (hace "+(-q.dias)+" día(s)). Entra a Créditos bancarios y paga o corrige la fecha."});
    else A.push({n:q.dias<=3?1:2,t:"Cuota de crédito "+(q.dias===0?"vence hoy":"vence en "+q.dias+" día(s)")+": "+nom,d:fm(q.monto)+" · "+fechaDMY(q.fechaVenc)+"."});});
  // 11. Boletas diarias sin emitir (días de hace 2 días o más)
  {const regs=new Map((data.boletasDiarias||[]).map(r=>[r.id,r]));
   const pb=ventasPorDiaZona(data).filter(x=>x.fecha<=mas(hoy,-2)&&x.fecha>=mas(hoy,-60)&&!(regs.get(x.id)||{}).emitida);
   if(pb.length)A.push({n:2,t:pb.length+" día(s) con boletas diarias por emitir",d:"El más antiguo es del "+fechaDMY(pb.map(x=>x.fecha).sort()[0])+" · "+fm(pb.reduce((a,x)=>a+x.monto,0))+" en total. Entra a Finanzas y control → Boletas diarias."});}
  // 9. Fotos por leer
  const fp=(data.fotosMaquina||[]).filter(f=>f.estado==="pendiente").length;
  if(fp)A.push({n:3,t:fp+" foto(s) de recarga por leer",d:"Mientras no se lean, el costo de esas ventas se calcula estimado. Revisa Fotos por leer."});
  A.sort((a,b)=>a.n-b.n);
  const col={1:"var(--red)",2:"#f97316",3:"var(--muted)"};const ico={1:"🔴",2:"🟠",3:"🔵"};
  return(
    <div>
      <div className="section">
        <div className="section-header"><h3>Alertas de control</h3></div>
        <div style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>Lo que podría escaparse hoy, ordenado de más a menos importante. Se calcula al abrir la pantalla.</div>
        {A.length===0?<div style={{padding:24,textAlign:"center",color:"var(--green)",fontWeight:700}}>✅ Todo en orden: no hay alertas.</div>
        :A.map((a,i)=><div key={i} style={{display:"flex",gap:10,padding:"10px 12px",marginBottom:8,border:"1px solid var(--border)",borderLeft:"4px solid "+col[a.n],borderRadius:8}}>
          <div style={{fontSize:16}}>{ico[a.n]}</div>
          <div><div style={{fontWeight:700,color:col[a.n]}}>{a.t}</div><div style={{fontSize:12,color:"var(--muted)",marginTop:2,lineHeight:1.5}}>{a.d}</div></div>
        </div>)}
      </div>
    </div>
  );
}
function EstadoResultados({data}){
  const [mes,setMes]=useState(mesActual());
  const prevMes=(()=>{const [y,m]=mes.split("-").map(Number);return m===1?(y-1)+"-12":y+"-"+String(m-1).padStart(2,"0");})();
  const [i1,f1]=rangoDeMes(mes),[i0,f0]=rangoDeMes(prevMes);
  const com1=useComisionesPOS(data,i1,f1);
  const com0=useComisionesPOS(data,i0,f0);
  const [rep,setRep]=useState([]);
  useEffect(()=>{(async()=>{const {data:r}=await supabase.from("repuestos_movimientos").select("*").eq("tipo","salida").gte("fecha",i0).lte("fecha",f1);setRep(toCamel(r||[]));})().catch(()=>setRep([]));},[mes,data.repuestos]);
  const maqs=data.maquinas.filter(m=>m.activa);
  const ids=new Set(maqs.map(m=>m.id));
  const calc=(k,com)=>{
    const ventas=data.ventas.filter(v=>v.fecha?.startsWith(k)&&ids.has(v.maquinaId));
    const tv=ventas.reduce((a,v)=>a+(+v.ingreso||0),0);
    const cp=maqs.reduce((a,m)=>a+costoDeVentas(data,ventas.filter(v=>v.maquinaId===m.id),m).costo,0);
    const cobs=data.cobranzas.filter(c=>c.fecha?.startsWith(k)&&ids.has(c.maquinaId));
    const tc=cobs.reduce((a,c)=>a+(+c.monto||0),0);
    const cc=cobs.reduce((a,c)=>{const m=maqs.find(x=>x.id===c.maquinaId);const mg=m&&m.margenGanancia!=null&&m.margenGanancia!==""?+m.margenGanancia:40;return a+(+c.monto||0)/(1+mg/100);},0);
    const tcom=maqs.reduce((a,m)=>a+(com[m.id]?.comision||0),0);
    const tmens=maqs.reduce((a,m)=>a+(com[m.id]?.mensual||0),0);
    const ta=maqs.reduce((a,m)=>a+(+m.alquiler||0),0);
    const tr=rep.filter(r=>r.fecha?.startsWith(k)).reduce((a,r)=>a+(+r.cantidad||0)*(+r.costoUnitario||0),0);
    const tg=data.gastos.filter(g=>gastoOperativo(g)&&g.fecha?.startsWith(k)).reduce((a,g)=>a+(+g.monto||0),0);
    const td=(data.devolucionesClientes||[]).filter(d=>d.fecha?.startsWith(k)).reduce((a,d)=>a+(+d.monto||0),0);
    const sueReal=data.gastos.filter(g=>g.categoria==="Sueldos"&&g.fecha?.startsWith(k));
    const sue=sueReal.length?sueReal.reduce((a,g)=>a+(+g.monto||0),0):(data.usuarios||[]).filter(u=>u.activo!==false&&+u.sueldo>0).reduce((a,u)=>a+(+u.sueldo||0),0);
    const ing=tv+tc,cost=cp+cc+tcom+tmens+ta+tr+tg+td;
    const util=ing-cost;
    return{tv,tc,ing,cp,cc,tcom,tmens,ta,tr,tg,td,cost,util,sue,utilFinal:util-sue,sueReal:sueReal.length>0};
  };
  const A=calc(mes,com1),B=calc(prevMes,com0);
  const fm=(n)=>"S/ "+(+n||0).toFixed(2);
  const FILAS=[
    ["Ingresos",null],["Ventas (Atento)","tv"],["Cobranzas de máquinas sin POS","tc"],["Total ingresos","ing",true],
    ["Costos",null],["Costo de los productos","cp"],["Costo estimado de las cobranzas","cc"],["Comisión del POS","tcom"],["Alquiler de POS y SIM","tmens"],["Alquiler de los lugares","ta"],["Repuestos usados","tr"],["Otras salidas operativas","tg"],["Devoluciones a clientes","td"],["Total costos","cost",true],
    ["Resultado",null],["Utilidad operativa","util",true],["Sueldos"+(A.sueReal?"":" (según usuarios)"),"sue"],["Utilidad después de sueldos","utilFinal",true],
  ];
  const var_=(a,b)=>b?((a-b)/Math.abs(b)*100):null;
  const esCosto=(k)=>["cp","cc","tcom","tmens","ta","tr","tg","td","cost","sue"].includes(k);
  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      <div className="section">
        <div className="section-header"><h3>Estado de resultados — {nombreMes(mes)}</h3></div>
        <div className="table-wrap"><table>
          <thead><tr><th></th><th>{nombreMes(prevMes)}</th><th>{nombreMes(mes)}</th><th>Variación</th></tr></thead>
          <tbody>{FILAS.map(([lbl,k,neg])=>k===null
            ?<tr key={lbl}><td colSpan={4} style={{fontWeight:800,color:"var(--accent)",fontSize:10,textTransform:"uppercase",paddingTop:10}}>{lbl}</td></tr>
            :<tr key={lbl} style={neg?{fontWeight:800,borderTop:"1px solid var(--border)"}:undefined}>
              <td>{lbl}</td><td style={{color:"var(--muted)"}}>{fm(B[k])}</td>
              <td style={{color:(k==="util"||k==="utilFinal")?(A[k]<0?"var(--red)":"var(--green)"):undefined}}>{fm(A[k])}</td>
              <td style={{fontSize:11,color:var_(A[k],B[k])==null?"var(--muted)":((var_(A[k],B[k])>0)===esCosto(k)?"var(--red)":"var(--green)")}}>{var_(A[k],B[k])==null?"—":(var_(A[k],B[k])>0?"+":"")+var_(A[k],B[k]).toFixed(0)+"%"}</td></tr>)}
            <tr style={{borderTop:"1px solid var(--border)"}}><td>Margen sobre venta</td><td style={{color:"var(--muted)"}}>{B.ing>0?(B.util/B.ing*100).toFixed(1)+"%":"—"}</td><td><strong>{A.ing>0?(A.util/A.ing*100).toFixed(1)+"%":"—"}</strong></td><td></td></tr>
            <tr><td>Ganancia sobre costos</td><td style={{color:"var(--muted)"}}>{B.cost>0?(B.util/B.cost*100).toFixed(1)+"%":"—"}</td><td><strong>{A.cost>0?(A.util/A.cost*100).toFixed(1)+"%":"—"}</strong></td><td></td></tr>
          </tbody>
        </table></div>
        <div style={{fontSize:11,color:"var(--muted)",marginTop:8,lineHeight:1.7}}>Usa los mismos cálculos del Dashboard (costo real con planograma, estimado sin él) y suma las cobranzas de las máquinas sin POS con su costo estimado, por eso la utilidad puede diferir un poco del Dashboard. El mes en curso aún está incompleto. Las compras de mercadería y las inversiones no entran aquí: se ven en el Flujo de caja.</div>
      </div>
    </div>
  );
}
// ─── Zonas de operación (Mina, Arequipa…): cada zona ve solo sus máquinas, productos, almacén, ventas y gastos ───
const ZONA_DEF="Arequipa";
const zonaDe=(r)=>(r&&r.zona)||ZONA_DEF;
const ZONA_COLS=["maquinas","productos","proveedores","ingresosLote","gastos","pagosProveedor","depositosPos","presupuestos","repuestos","listasPrecios"];
function filtrarZona(d,zona){
  if(!d)return d;
  if(!zona||zona==="todas")return{...d,zonaActual:null};
  const cfg=(d.zonas||[]).find(z=>z.nombre===zona)||{nombre:zona,modelo:"propio"};
  const dz=(r)=>zonaDe(r)===zona;
  const maqs=(d.maquinas||[]).filter(dz);
  const mids=new Set(maqs.map(m=>m.id));
  const prods=(d.productos||[]).filter(dz);
  const pids=new Set(prods.map(p=>p.id));
  const porMaq=(l)=>(l||[]).filter(r=>mids.has(r.maquinaId));
  const cafs=(d.cafeteras||[]).filter(c=>!c.maquinaId||mids.has(c.maquinaId));
  const cids=new Set(cafs.map(c=>c.id));
  const todasM=new Set((d.maquinas||[]).map(m=>m.id));
  return{...d,zonaActual:cfg,
    maquinas:maqs,productos:prods,cafeteras:cafs,
    ventas:porMaq(d.ventas),ventasAtento:porMaq(d.ventasAtento),cobranzas:porMaq(d.cobranzas),
    stockMaquina:porMaq(d.stockMaquina),tickets:porMaq(d.tickets),planogramas:porMaq(d.planogramas),
    fotosMaquina:porMaq(d.fotosMaquina),devolucionesClientes:porMaq(d.devolucionesClientes),
    recargas:porMaq(d.recargas),sugerencias:porMaq(d.sugerencias),devoluciones:porMaq(d.devoluciones),
    ventasCafeteras:(d.ventasCafeteras||[]).filter(v=>cids.has(v.cafeteraId)),
    traslados:(d.traslados||[]).filter(t=>mids.has(t.maquinaId)||pids.has(t.productoId)),
    stock:(d.stock||[]).filter(x=>pids.has(x.productoId)),
    lotes:(d.lotes||[]).filter(l=>pids.has(l.productoId)),
    gastos:(d.gastos||[]).filter(g=>g.maquinaId&&todasM.has(g.maquinaId)?mids.has(g.maquinaId):dz(g)),
    proveedores:(d.proveedores||[]).filter(dz),ingresosLote:(d.ingresosLote||[]).filter(dz),
    pagosProveedor:(d.pagosProveedor||[]).filter(dz),depositosPos:(d.depositosPos||[]).filter(dz),
    presupuestos:(d.presupuestos||[]).filter(dz),repuestos:(d.repuestos||[]).filter(dz),
    listasPrecios:(d.listasPrecios||[]).filter(dz)};
}
// Zona de cada operación de Niubiz: el código de comercio del reporte → máquina (por los reportes de Atento) → zona de esa máquina
// Máquina de un comercio (POS) según la fecha: si el POS se movió de una máquina a otra, cada fecha va a la máquina que lo tenía entonces
function maquinaDeComercioFecha(d){
  const por={};
  (d.ventasAtento||[]).forEach(v=>{const c=String(v.comercio||"").trim();if(!c||!v.maquinaId)return;(por[c]=por[c]||[]).push({id:v.maquinaId,desde:String(v.desde||v.fecha||"").slice(0,10)});});
  Object.values(por).forEach(l=>l.sort((a,b)=>a.desde.localeCompare(b.desde)));
  return(com,fecha)=>{const l=por[String(com||"").trim()];if(!l||!l.length)return null;const f=String(fecha||"").slice(0,10);let r=l[0].id;if(f)l.forEach(x=>{if(x.desde&&x.desde<=f)r=x.id;});return r;};
}
function zonaDeComercio(d){
  const mapa={};(d.ventasAtento||[]).forEach(v=>{const c=String(v.comercio||"").trim();if(c&&v.maquinaId&&!mapa[c])mapa[c]=v.maquinaId;});
  const maqs=new Map((d.maquinas||[]).map(m=>[m.id,m]));
  return(com)=>{const m=maqs.get(mapa[String(com||"").trim()]);return m?zonaDe(m):null;};
}
// Precios de una zona con minimarket: costo del minimarket → lo que le pagas, precio de su tienda y precio sugerido en la máquina
function precioZonaTienda(costoTienda,z){
  const c=+costoTienda;if(!(c>0)||!z)return null;
  const pt=+z.pctTienda||0,pm=+z.pctMio||0,pe=+z.pctExtra||0;
  const pagas=Math.round(c*(1+pt/100)*100)/100;
  const precioTienda=Math.round(c*(1+(pt+pm)/100)*100)/100;
  const precioMaq=Math.ceil(precioTienda*(1+pe/100)*10-1e-9)/10;
  return{pagas,precioTienda,precioMaq,ganas:Math.round((precioMaq-pagas)*100)/100};
}
function Zonas({data,dataZ,save,setZona}){
  const zonas=data.zonas||[];
  const mes=mesActual();const [i,f]=rangoDeMes(mes);
  const [edit,setEdit]=useState(null);
  const [nueva,setNueva]=useState(null);
  const guardar=async(z)=>{await save("zonas",z.id,{id:z.id,nombre:z.nombre.trim(),modelo:z.modelo,pctTienda:+z.pctTienda||0,pctMio:+z.pctMio||0,pctExtra:+z.pctExtra||0});setEdit(null);setNueva(null);};
  const filas=zonas.map(z=>{
    const maqs=data.maquinas.filter(m=>zonaDe(m)===z.nombre);const ids=new Set(maqs.map(m=>m.id));
    const ventas=data.ventas.filter(v=>ids.has(v.maquinaId)&&v.fecha>=i&&v.fecha<=f).reduce((a,v)=>a+(+v.ingreso||0),0);
    const prods=data.productos.filter(p=>zonaDe(p)===z.nombre).length;
    const deuda=0;
    return{z,maqs:maqs.length,activas:maqs.filter(m=>m.activa!==false).length,ventas,prods};
  });
  const Form=({v,setV})=>(<div className="modal-overlay"><div className="modal">
    <h3>{v.creando?"Nueva zona":"Editar zona: "+v.nombre}</h3>
    <div className="form-group"><label>Nombre</label><input value={v.nombre} onChange={e=>setV({...v,nombre:e.target.value})} placeholder="Ej: Mina, Cusco…"/></div>
    <div className="form-group"><label>Tipo de operación</label><select value={v.modelo} onChange={e=>setV({...v,modelo:e.target.value})}><option value="propio">Propia (compro y fijo mis precios)</option><option value="tienda">Con minimarket (reparto de ganancia)</option></select></div>
    {v.modelo==="tienda"&&<div className="form-row">
      <div className="form-group"><label>% del minimarket</label><input type="number" value={v.pctTienda} onChange={e=>setV({...v,pctTienda:e.target.value})}/></div>
      <div className="form-group"><label>% mío</label><input type="number" value={v.pctMio} onChange={e=>setV({...v,pctMio:e.target.value})}/></div>
    </div>}
    {v.modelo==="tienda"&&<div className="form-group"><label>% extra que se sube en la máquina (todo mío)</label><input type="number" value={v.pctExtra} onChange={e=>setV({...v,pctExtra:e.target.value})}/></div>}
    {v.modelo==="tienda"&&(()=>{const r=precioZonaTienda(10,v);return r?<div className="info-box" style={{fontSize:12}}>Ejemplo con costo S/ 10.00: pagas S/ {r.pagas.toFixed(2)} · tienda vende a S/ {r.precioTienda.toFixed(2)} · máquina S/ {r.precioMaq.toFixed(2)} · ganas S/ {r.ganas.toFixed(2)} por unidad.</div>:null;})()}
    <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>{setEdit(null);setNueva(null);}}>Cancelar</button><button className="btn btn-primary" disabled={!v.nombre.trim()} onClick={()=>guardar(v)}>Guardar</button></div>
  </div></div>);
  return(
    <div>
      <div className="section">
        <div className="section-header"><h3>Zonas de operación</h3><button className="btn btn-primary btn-sm" onClick={()=>setNueva({id:uid(),creando:true,nombre:"",modelo:"propio",pctTienda:"10",pctMio:"20",pctExtra:"10"})}><Icon name="plus" size={13}/> Nueva zona</button></div>
        <div style={{fontSize:12,color:"var(--muted)",lineHeight:1.6,marginBottom:10}}>Cada zona tiene sus propias máquinas, productos, almacén, proveedores, ventas y gastos. Elige la zona arriba a la izquierda (menú) y toda la app se filtra. Para pasar una máquina a otra zona, edítala en Máquinas. Ventas de {nombreMes(mes)}.</div>
        <div className="table-wrap"><table>
          <thead><tr><th>Zona</th><th>Operación</th><th>Máquinas</th><th>Productos</th><th>Ventas del mes</th><th>Acciones</th></tr></thead>
          <tbody>{filas.map(({z,maqs,activas,ventas,prods})=>(<tr key={z.id}>
            <td><strong>{z.nombre}</strong></td>
            <td style={{fontSize:12}}>{z.modelo==="tienda"?<span>Con minimarket: {+z.pctTienda||0}% tienda · {+z.pctMio||0}% mío · +{+z.pctExtra||0}% extra mío</span>:"Propia"}</td>
            <td>{activas} <span style={{color:"var(--muted)",fontSize:11}}>de {maqs}</span></td><td>{prods}</td><td><strong>{fmt(ventas)}</strong></td>
            <td style={{whiteSpace:"nowrap"}}><button className="btn btn-secondary btn-sm" onClick={()=>setZona(z.nombre)}>Ver esta zona</button> <button className="btn btn-secondary btn-sm" onClick={()=>setEdit({...z,pctTienda:String(z.pctTienda??""),pctMio:String(z.pctMio??""),pctExtra:String(z.pctExtra??"")})}><Icon name="edit" size={12}/></button></td></tr>))}
            {filas.length===0&&<tr><td colSpan={6} style={{padding:20,textAlign:"center",color:"var(--muted)"}}>Aún no hay zonas.</td></tr>}</tbody>
        </table></div>
      </div>
      {edit&&<Form v={edit} setV={setEdit}/>}
      {nueva&&<Form v={nueva} setV={setNueva}/>}
    </div>
  );
}
// ─── Créditos bancarios (solo administrador): cuotas con vencimiento y alertas ───
const sumarMeses=(iso,n)=>{const [y,m,d]=String(iso).split("-").map(Number);const t=new Date(y,m-1+n,1);const ult=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();const p=x=>String(x).padStart(2,"0");return t.getFullYear()+"-"+p(t.getMonth()+1)+"-"+p(Math.min(d,ult));};
const diasEntre=(a,b)=>Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/86400000);
// Cuotas que requieren atención: vencidas, o que vencen en los próximos 'dias' días
function cuotasEnAlerta(data,dias=7){
  const hoy=ahoraLocal().fecha;
  const vivos=new Set((data.creditos||[]).filter(c=>c.estado!=="cancelado").map(c=>c.id));
  return (data.creditosCuotas||[]).filter(q=>!q.pagada&&vivos.has(q.creditoId)&&q.fechaVenc&&diasEntre(hoy,q.fechaVenc)<=dias)
    .map(q=>({...q,dias:diasEntre(hoy,q.fechaVenc),credito:(data.creditos||[]).find(c=>c.id===q.creditoId)}))
    .sort((a,b)=>a.fechaVenc.localeCompare(b.fechaVenc));
}

// ─── Pagos programados: recordatorios de pagos (SIM, suscripción Atento, alquileres, impuestos…) con fecha, aviso y repetición ───
const REPETIR_PAGO={unica:"Una sola vez",semanal:"Cada semana",mensual:"Cada mes",anual:"Cada año"};
const CATEG_PAGO=["SIM / chip de datos","Suscripción Atento","Alquiler","Proveedor","Impuestos / SUNAT","Servicios (luz, agua, internet)","Sueldos","Otro"];
const siguienteFechaPago=(f,rep)=>rep==="semanal"?sumarDias(f,7):rep==="anual"?sumarMeses(f,12):sumarMeses(f,1);
function pagosEnAlerta(data){
  const hoy=ahoraLocal().fecha;
  return (data.pagosProgramados||[]).filter(x=>!x.pagado&&x.fechaVenc&&diasEntre(hoy,x.fechaVenc)<=(x.avisoDias==null?3:+x.avisoDias))
    .map(x=>({...x,dias:diasEntre(hoy,x.fechaVenc)})).sort((a,b)=>a.fechaVenc.localeCompare(b.fechaVenc));
}
function PagosProgramados({data,save,del}){
  const hoy=ahoraLocal().fecha;
  const fm=(n)=>"S/ "+(+n||0).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2});
  const FORM0={concepto:"",categoria:CATEG_PAGO[0],proveedor:"",maquinaId:"",monto:"",fechaVenc:hoy,repetir:"mensual",avisoDias:"3",nota:""};
  const [form,setForm]=useState(null);
  const [pago,setPago]=useState(null);
  const [ver,setVer]=useState("pendientes");
  const [guardando,setGuardando]=useState(false);
  const todos=data.pagosProgramados||[];
  const pend=todos.filter(x=>!x.pagado).sort((a,b)=>String(a.fechaVenc).localeCompare(String(b.fechaVenc)));
  const hechos=todos.filter(x=>x.pagado).sort((a,b)=>String(b.fechaPago||b.fechaVenc).localeCompare(String(a.fechaPago||a.fechaVenc)));
  const alertas=pagosEnAlerta(data);
  const semana=pend.filter(x=>diasEntre(hoy,x.fechaVenc)<=7).reduce((a,x)=>a+(+x.monto||0),0);
  const mesK=hoy.slice(0,7);
  const delMes=pend.filter(x=>String(x.fechaVenc).startsWith(mesK)||x.fechaVenc<hoy).reduce((a,x)=>a+(+x.monto||0),0);
  const estado=(x)=>{if(x.pagado)return{t:"Pagado",c:"green"};const d=diasEntre(hoy,x.fechaVenc);
    if(d<0)return{t:"Vencido hace "+(-d)+" d",c:"red"};if(d===0)return{t:"Vence hoy",c:"red"};if(d<=(x.avisoDias==null?3:+x.avisoDias))return{t:"Vence en "+d+" d",c:"amber"};return{t:"En "+d+" d",c:"blue"};};
  const maqNom=(id)=>{const m=(data.maquinas||[]).find(m=>m.id===id);return m?String(m.nombre).trim():"";};
  const guardar=async()=>{
    const f=form;
    if(!f.concepto.trim()){alert("Escribe el concepto del pago (ej: Pago de SIM).");return;}
    if(!f.fechaVenc){alert("Pon la fecha en que vence el pago.");return;}
    setGuardando(true);
    try{
      const id=f.editId||uid();
      const base=f.editId?(todos.find(x=>x.id===f.editId)||{}):{};
      await save("pagosProgramados",id,{...base,id,concepto:f.concepto.trim(),categoria:f.categoria,proveedor:f.proveedor.trim(),maquinaId:f.maquinaId||null,monto:+f.monto||0,fechaVenc:f.fechaVenc,repetir:f.repetir,avisoDias:f.avisoDias===""?3:Math.max(0,Math.floor(+f.avisoDias)),pagado:!!base.pagado,nota:f.nota.trim()});
      setForm(null);notificar(f.editId?"Pago actualizado":"Pago programado");
    }catch(e){alert("No se pudo guardar: "+(e.message||e));}
    setGuardando(false);
  };
  const confirmarPago=async()=>{
    const x=pago.x;if(!pago.fecha||!(+pago.monto>=0)){alert("Pon la fecha y el monto pagado.");return;}
    try{
      await save("pagosProgramados",x.id,{...x,pagado:true,fechaPago:pago.fecha,montoPagado:+pago.monto});
      if(x.repetir&&x.repetir!=="unica"){
        let nf=siguienteFechaPago(x.fechaVenc,x.repetir);
        const nid=uid();
        await save("pagosProgramados",nid,{id:nid,concepto:x.concepto,categoria:x.categoria,proveedor:x.proveedor,maquinaId:x.maquinaId||null,monto:x.monto,fechaVenc:nf,repetir:x.repetir,avisoDias:x.avisoDias,pagado:false,nota:x.nota});
        notificar("Pagado. Próximo aviso: "+fechaDMY(nf));
      }else notificar("Pago registrado");
      setPago(null);
    }catch(e){alert("No se pudo guardar: "+(e.message||e));}
  };
  const deshacer=async(x)=>{if(!window.confirm("¿Volver a marcar este pago como pendiente?"))return;await save("pagosProgramados",x.id,{...x,pagado:false,fechaPago:null,montoPagado:null});};
  const eliminar=async(x)=>{if(!window.confirm("¿Eliminar «"+x.concepto+"»? Si es un pago repetido, también deja de avisarse."))return;await del("pagosProgramados",x.id);notificar("Pago eliminado");};
  const lista=ver==="pendientes"?pend:hechos;
  return(
    <div>
      <div className="cards">
        <div className="card"><div className="card-label">Alertas</div><div className={"card-value "+(alertas.some(a=>a.dias<0)?"red":alertas.length?"amber":"green")}>{alertas.length}</div><div className="card-sub">vencidos o por vencer según su aviso</div></div>
        <div className="card"><div className="card-label">Por pagar en 7 días</div><div className="card-value amber">{fm(semana)}</div></div>
        <div className="card"><div className="card-label">Por pagar este mes</div><div className="card-value">{fm(delMes)}</div><div className="card-sub">incluye lo vencido</div></div>
        <div className="card"><div className="card-label">Próximo pago</div><div className="card-value">{pend[0]?fm(pend[0].monto):"—"}</div><div className="card-sub">{pend[0]?fechaDMY(pend[0].fechaVenc)+" · "+pend[0].concepto:"Nada pendiente"}</div></div>
      </div>
      {alertas.length>0&&<div className="section" style={{borderLeft:"4px solid "+(alertas.some(a=>a.dias<0)?"var(--red)":"#f97316")}}>
        <div style={{padding:"10px 14px"}}><strong>⚠️ Pagos que requieren atención</strong>
          {alertas.map(a=><div key={a.id} style={{fontSize:13,marginTop:6}}>{a.dias<0?"🔴":a.dias<=1?"🟠":"🟡"} <strong>{a.concepto}</strong> · {fm(a.monto)} · {a.dias<0?"venció hace "+(-a.dias)+" día(s) ("+fechaDMY(a.fechaVenc)+")":a.dias===0?"vence HOY":"vence en "+a.dias+" día(s) ("+fechaDMY(a.fechaVenc)+")"}</div>)}
        </div></div>}
      <div className="section">
        <div className="section-header" style={{flexWrap:"wrap",gap:8}}>
          <h3>Pagos programados</h3>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            <button className={"btn btn-sm "+(ver==="pendientes"?"btn-primary":"btn-secondary")} onClick={()=>setVer("pendientes")}>Pendientes ({pend.length})</button>
            <button className={"btn btn-sm "+(ver==="pagados"?"btn-primary":"btn-secondary")} onClick={()=>setVer("pagados")}>Pagados ({hechos.length})</button>
            <button className="btn btn-primary btn-sm" onClick={()=>setForm({...FORM0})}><Icon name="plus" size={13}/> Nuevo pago</button>
          </div>
        </div>
        {lista.length===0&&<div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>{ver==="pendientes"?"No tienes pagos pendientes. Usa «Nuevo pago» para programar el SIM, la suscripción de Atento, etc.":"Aún no hay pagos marcados como pagados."}</div>}
        {lista.length>0&&<div style={{overflowX:"auto"}}><table><thead><tr><th>Vence</th><th>Concepto</th><th>Monto</th><th>Repite</th><th>Aviso</th><th>Estado</th><th></th></tr></thead><tbody>
          {lista.map(x=>{const e=estado(x);return(<tr key={x.id}>
            <td style={{whiteSpace:"nowrap"}}>{fechaDMY(x.fechaVenc)}</td>
            <td><strong>{x.concepto}</strong><div style={{fontSize:11,color:"var(--muted)"}}>{[x.categoria,x.proveedor,maqNom(x.maquinaId),x.nota].filter(Boolean).join(" · ")}</div></td>
            <td>{fm(x.pagado&&x.montoPagado!=null?x.montoPagado:x.monto)}</td>
            <td style={{fontSize:12}}>{REPETIR_PAGO[x.repetir]||"Una sola vez"}</td>
            <td style={{fontSize:12}}>{x.avisoDias==null?3:x.avisoDias} d antes</td>
            <td><span className="badge" style={{color:"var(--"+e.c+")"}}>{e.t}{x.pagado&&x.fechaPago?" · "+fechaDMY(x.fechaPago):""}</span></td>
            <td style={{whiteSpace:"nowrap"}}>
              {!x.pagado&&<button className="btn btn-primary btn-sm" onClick={()=>setPago({x,fecha:hoy,monto:String(x.monto||"")})}>Pagar</button>}
              {x.pagado&&<button className="btn btn-secondary btn-sm" onClick={()=>deshacer(x)}>Deshacer</button>}
              {!x.pagado&&<button className="btn btn-secondary btn-sm" style={{marginLeft:6}} onClick={()=>setForm({editId:x.id,concepto:x.concepto||"",categoria:x.categoria||CATEG_PAGO[0],proveedor:x.proveedor||"",maquinaId:x.maquinaId||"",monto:String(x.monto||""),fechaVenc:x.fechaVenc,repetir:x.repetir||"unica",avisoDias:String(x.avisoDias==null?3:x.avisoDias),nota:x.nota||""})}>Editar</button>}
              <button className="btn btn-secondary btn-sm" style={{marginLeft:6}} onClick={()=>eliminar(x)}>🗑</button>
            </td></tr>);})}
        </tbody></table></div>}
      </div>
      {form&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}><h3 style={{margin:0}}>{form.editId?"Editar pago":"Nuevo pago programado"}</h3><CloseBtn onClick={()=>setForm(null)}/></div>
        <div className="form-group"><label>Concepto *</label><input value={form.concepto} onChange={e=>setForm({...form,concepto:e.target.value})} placeholder="Ej: Pago de SIM GAMA14, Suscripción Atento"/></div>
        <div className="form-row">
          <div className="form-group"><label>Tipo</label><select value={form.categoria} onChange={e=>setForm({...form,categoria:e.target.value})}>{CATEG_PAGO.map(c=><option key={c}>{c}</option>)}</select></div>
          <div className="form-group"><label>Monto (S/)</label><input type="number" step="0.01" value={form.monto} onChange={e=>setForm({...form,monto:e.target.value})}/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Vence el *</label><input type="date" value={form.fechaVenc} onChange={e=>setForm({...form,fechaVenc:e.target.value})}/></div>
          <div className="form-group"><label>Se repite</label><select value={form.repetir} onChange={e=>setForm({...form,repetir:e.target.value})}>{Object.entries(REPETIR_PAGO).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Avisarme (días antes)</label><input type="number" min="0" value={form.avisoDias} onChange={e=>setForm({...form,avisoDias:e.target.value})}/></div>
          <div className="form-group"><label>Máquina (opcional)</label><select value={form.maquinaId} onChange={e=>setForm({...form,maquinaId:e.target.value})}><option value="">— Ninguna —</option>{(data.maquinas||[]).slice().sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre),"es",{numeric:true})).map(m=><option key={m.id} value={m.id}>{String(m.nombre).trim()}</option>)}</select></div>
        </div>
        <div className="form-group"><label>Proveedor (opcional)</label><input value={form.proveedor} onChange={e=>setForm({...form,proveedor:e.target.value})} placeholder="Ej: Atento, Claro, Entel"/></div>
        <div className="form-group"><label>Nota (opcional)</label><input value={form.nota} onChange={e=>setForm({...form,nota:e.target.value})} placeholder="Ej: se paga por transferencia"/></div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setForm(null)}>Cancelar</button><button className="btn btn-primary" disabled={guardando} onClick={guardar}>{guardando?"Guardando…":"Guardar"}</button></div>
      </div></div>}
      {pago&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}><h3 style={{margin:0}}>Pagar: {pago.x.concepto}</h3><CloseBtn onClick={()=>setPago(null)}/></div>
        <div className="info-box" style={{fontSize:12}}>Vencía el {fechaDMY(pago.x.fechaVenc)}{pago.x.repetir&&pago.x.repetir!=="unica"?" · al confirmar se programa el siguiente ("+(REPETIR_PAGO[pago.x.repetir]||"").toLowerCase()+")":""}</div>
        <div className="form-row">
          <div className="form-group"><label>Fecha de pago</label><input type="date" value={pago.fecha} onChange={e=>setPago({...pago,fecha:e.target.value})}/></div>
          <div className="form-group"><label>Monto pagado (S/)</label><input type="number" step="0.01" value={pago.monto} onChange={e=>setPago({...pago,monto:e.target.value})}/></div>
        </div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setPago(null)}>Cancelar</button><button className="btn btn-primary" onClick={confirmarPago}>Confirmar pago</button></div>
      </div></div>}
    </div>
  );
}
function CreditosBancarios({data,save,del,sesionUsuario=null}){
  const hoy=ahoraLocal().fecha;
  const fm=(n)=>"S/ "+(+n||0).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2});
  const creditos=(data.creditos||[]).slice().sort((a,b)=>String(a.estado==="cancelado").localeCompare(String(b.estado==="cancelado"))||String(a.nombre).localeCompare(String(b.nombre)));
  const cuotas=data.creditosCuotas||[];
  const [abierto,setAbierto]=useState(null);
  const [form,setForm]=useState(null);   // alta / edición de crédito
  const [pago,setPago]=useState(null);   // {q,fecha,monto,nota}
  const [edQ,setEdQ]=useState(null);     // editar una cuota
  const [guardando,setGuardando]=useState(false);
  const FORM0={nombre:"",banco:"",montoPrestado:"",fechaDesembolso:hoy,tasa:"",nCuotas:"12",montoCuota:"",primeraCuota:sumarMeses(hoy,1),nota:""};
  const de=(cid)=>cuotas.filter(q=>q.creditoId===cid).sort((a,b)=>(a.nro||0)-(b.nro||0));
  const estadoQ=(q)=>{if(q.pagada)return{t:"Pagada",c:"green"};const d=diasEntre(hoy,q.fechaVenc);
    if(d<0)return{t:"Vencida hace "+(-d)+" d",c:"red"};if(d===0)return{t:"Vence hoy",c:"red"};if(d<=7)return{t:"Vence en "+d+" d",c:"amber"};return{t:"Al día · "+d+" d",c:"blue"};};
  const alertas=cuotasEnAlerta(data,7);
  const pend=cuotas.filter(q=>!q.pagada&&(data.creditos||[]).some(c=>c.id===q.creditoId&&c.estado!=="cancelado"));
  const deuda=pend.reduce((a,q)=>a+(+q.monto||0),0);
  const prox=pend.slice().sort((a,b)=>a.fechaVenc.localeCompare(b.fechaVenc))[0];
  const mesK=hoy.slice(0,7);
  const delMes=pend.filter(q=>q.fechaVenc.startsWith(mesK)).reduce((a,q)=>a+(+q.monto||0),0);
  const guardar=async()=>{
    const f=form;const n=Math.max(0,Math.floor(+f.nCuotas||0));
    if(!f.nombre.trim()){alert("Ponle un nombre al crédito.");return;}
    if(!f.editId&&(!(n>0)||!(+f.montoCuota>0)||!f.primeraCuota)){alert("Pon el número de cuotas, el monto de la cuota y la fecha de la primera cuota.");return;}
    setGuardando(true);
    try{
      const id=f.editId||uid();
      const base=f.editId?(creditos.find(c=>c.id===f.editId)||{}):{};
      await save("creditos",id,{...base,id,nombre:f.nombre.trim(),banco:f.banco.trim(),montoPrestado:+f.montoPrestado||0,fechaDesembolso:f.fechaDesembolso||null,tasa:f.tasa===""?null:+f.tasa,nCuotas:f.editId?(base.nCuotas||0):n,montoCuota:f.editId?(base.montoCuota||0):+f.montoCuota,primeraCuota:f.editId?(base.primeraCuota||null):f.primeraCuota,estado:base.estado||"activo",nota:f.nota||""});
      if(!f.editId){for(let i=0;i<n;i++){const qid=uid();await save("creditosCuotas",qid,{id:qid,creditoId:id,nro:i+1,fechaVenc:sumarMeses(f.primeraCuota,i),monto:+f.montoCuota,pagada:false});}}
      setForm(null);notificar(f.editId?"Crédito actualizado":"Crédito registrado con sus "+n+" cuotas");
    }catch(e){alert("No se pudo guardar: "+(e.message||e));}
    setGuardando(false);
  };
  const eliminar=async(c)=>{
    if(!window.confirm("¿Eliminar el crédito «"+c.nombre+"» y todas sus cuotas? Esto no se puede deshacer."))return;
    for(const q of de(c.id))await del("creditosCuotas",q.id);
    await del("creditos",c.id);notificar("Crédito eliminado");
  };
  const confirmarPago=async()=>{
    const q=pago.q;if(!(+pago.monto>=0)||!pago.fecha){alert("Pon la fecha y el monto pagado.");return;}
    await save("creditosCuotas",q.id,{...q,pagada:true,fechaPago:pago.fecha,montoPagado:+pago.monto,nota:pago.nota||q.nota||""});
    setPago(null);notificar("Cuota "+q.nro+" pagada");
  };
  const deshacer=async(q)=>{if(!window.confirm("¿Marcar esta cuota como NO pagada?"))return;await save("creditosCuotas",q.id,{...q,pagada:false,fechaPago:null,montoPagado:null});};
  const guardarCuota=async()=>{
    if(!edQ.fechaVenc||!(+edQ.monto>=0)){alert("Pon la fecha de vencimiento y el monto.");return;}
    await save("creditosCuotas",edQ.q.id,{...edQ.q,fechaVenc:edQ.fechaVenc,monto:+edQ.monto});setEdQ(null);
  };
  const totalPagar=(f)=>(Math.floor(+f.nCuotas||0))*(+f.montoCuota||0);
  return(
    <div>
      <div className="cards">
        <div className="card"><div className="card-label">Deuda pendiente (cuotas)</div><div className="card-value red">{fm(deuda)}</div><div className="card-sub">{pend.length} cuota(s) por pagar</div></div>
        <div className="card"><div className="card-label">A pagar este mes</div><div className="card-value amber">{fm(delMes)}</div></div>
        <div className="card"><div className="card-label">Próxima cuota</div><div className="card-value">{prox?fm(prox.monto):"—"}</div><div className="card-sub">{prox?fechaDMY(prox.fechaVenc)+" · "+((data.creditos||[]).find(c=>c.id===prox.creditoId)?.nombre||""):"sin cuotas pendientes"}</div></div>
        <div className="card"><div className="card-label">Alertas</div><div className={"card-value "+(alertas.some(a=>a.dias<0)?"red":alertas.length?"amber":"green")}>{alertas.length}</div><div className="card-sub">vencidas o por vencer en 7 días</div></div>
      </div>
      {alertas.length>0&&<div className="section" style={{borderLeft:"4px solid "+(alertas.some(a=>a.dias<0)?"var(--red)":"#f97316")}}>
        <div style={{padding:"10px 14px"}}><strong>⚠️ Cuotas que requieren atención</strong>
          {alertas.map(a=><div key={a.id} style={{fontSize:13,marginTop:6}}>{a.dias<0?"🔴":a.dias<=3?"🟠":"🟡"} <strong>{a.credito?.nombre||"Crédito"}</strong> · cuota {a.nro} · {fm(a.monto)} · {a.dias<0?"venció hace "+(-a.dias)+" día(s) ("+fechaDMY(a.fechaVenc)+")":a.dias===0?"vence HOY":"vence el "+fechaDMY(a.fechaVenc)+" (en "+a.dias+" días)"}</div>)}
        </div></div>}
      <div className="section">
        <div className="section-header"><h3>Créditos bancarios — GAMAR Vending</h3><button className="btn btn-primary btn-sm" onClick={()=>setForm({...FORM0})}><Icon name="plus" size={13}/> Nuevo crédito</button></div>
        {creditos.length===0&&<div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Aún no registraste créditos. Usa «Nuevo crédito» (puedes registrar todos los que tengas).</div>}
        {creditos.map(c=>{
          const qs=de(c.id);const pag=qs.filter(q=>q.pagada).length;const sal=qs.filter(q=>!q.pagada).reduce((a,q)=>a+(+q.monto||0),0);
          const pr=qs.find(q=>!q.pagada);const ab=abierto===c.id;
          const tot=qs.reduce((a,q)=>a+(+q.monto||0),0);
          return(<div key={c.id} style={{border:"1px solid var(--border)",borderRadius:12,margin:"0 14px 12px",overflow:"hidden",opacity:c.estado==="cancelado"?.6:1}}>
            <div style={{padding:"12px 14px",display:"flex",gap:12,flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",cursor:"pointer"}} onClick={()=>setAbierto(ab?null:c.id)}>
              <div style={{minWidth:200}}>
                <div style={{fontWeight:800,fontSize:15}}>🏦 {c.nombre}{c.estado==="cancelado"&&<span className="badge" style={{marginLeft:8}}>Cancelado</span>}</div>
                <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{c.banco||"Banco sin indicar"} · prestado {fm(c.montoPrestado)}{c.tasa!=null&&c.tasa!==""?" · TEA "+c.tasa+"%":""}{c.fechaDesembolso?" · desde "+fechaDMY(c.fechaDesembolso):""}</div>
                <div style={{display:"flex",alignItems:"center",gap:8,marginTop:8}}><div style={{width:160,height:7,background:"rgba(0,0,0,.08)",borderRadius:4,overflow:"hidden"}}><div style={{width:(qs.length?pag/qs.length*100:0)+"%",height:"100%",background:"var(--green)"}}/></div><span style={{fontSize:11,color:"var(--muted)"}}>{pag} de {qs.length} cuotas pagadas</span></div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:11,color:"var(--muted)"}}>Saldo por pagar</div><div style={{fontWeight:800,fontSize:16,color:"var(--red)"}}>{fm(sal)}</div>
                {pr&&<div style={{marginTop:4}}><span className={"badge "+estadoQ(pr).c}>Cuota {pr.nro}: {fechaDMY(pr.fechaVenc)} · {fm(pr.monto)} · {estadoQ(pr).t}</span></div>}
              </div>
            </div>
            {ab&&<div style={{borderTop:"1px solid var(--border)",padding:"10px 14px",background:"rgba(0,0,0,.015)"}}>
              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:10,alignItems:"center"}}>
                <button className="btn btn-secondary btn-sm" onClick={()=>setForm({editId:c.id,nombre:c.nombre||"",banco:c.banco||"",montoPrestado:String(c.montoPrestado??""),fechaDesembolso:c.fechaDesembolso||"",tasa:c.tasa!=null?String(c.tasa):"",nCuotas:String(c.nCuotas||qs.length),montoCuota:String(c.montoCuota||""),primeraCuota:c.primeraCuota||"",nota:c.nota||""})}><Icon name="edit" size={12}/> Editar datos</button>
                <button className="btn btn-secondary btn-sm" onClick={async()=>{await save("creditos",c.id,{...c,estado:c.estado==="cancelado"?"activo":"cancelado"});}}>{c.estado==="cancelado"?"Reactivar":"Marcar como cancelado"}</button>
                <button className="btn btn-danger btn-sm" onClick={()=>eliminar(c)}><Icon name="trash" size={12}/> Eliminar</button>
                <span style={{fontSize:11,color:"var(--muted)"}}>Total de cuotas {fm(tot)}{+c.montoPrestado>0?" · intereses y costos aprox. "+fm(tot-c.montoPrestado):""}</span>
              </div>
              {c.nota&&<div style={{fontSize:12,color:"var(--muted)",marginBottom:8}}>📝 {c.nota}</div>}
              <div className="table-wrap"><table>
                <thead><tr><th>N°</th><th>Vence</th><th>Monto</th><th>Estado</th><th>Pagada</th><th></th></tr></thead>
                <tbody>{qs.map(q=>{const e=estadoQ(q);return(<tr key={q.id}>
                  <td>{q.nro}</td><td>{fechaDMY(q.fechaVenc)}</td><td><strong>{fm(q.monto)}</strong></td>
                  <td><span className={"badge "+e.c}>{e.t}</span></td>
                  <td style={{fontSize:12,color:"var(--muted)"}}>{q.pagada?fechaDMY(q.fechaPago)+" · "+fm(q.montoPagado)+(q.nota?" · "+q.nota:""):"—"}</td>
                  <td style={{whiteSpace:"nowrap"}}>{q.pagada
                    ?<button className="btn btn-secondary btn-sm" onClick={()=>deshacer(q)}>Deshacer</button>
                    :<><button className="btn btn-primary btn-sm" onClick={()=>setPago({q,fecha:hoy,monto:String(q.monto||""),nota:""})}>✓ Pagar</button> <button className="btn btn-secondary btn-sm" onClick={()=>setEdQ({q,fechaVenc:q.fechaVenc,monto:String(q.monto||"")})}><Icon name="edit" size={12}/></button></>}</td></tr>);})}</tbody>
              </table></div>
            </div>}
          </div>);
        })}
      </div>
      {form&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}><h3 style={{margin:0}}>{form.editId?"Editar crédito":"Nuevo crédito bancario"}</h3><CloseBtn onClick={()=>setForm(null)}/></div>
        <div className="form-row">
          <div className="form-group"><label>Nombre del crédito</label><input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} placeholder="Ej: Capital de trabajo 1"/></div>
          <div className="form-group"><label>Banco</label><input value={form.banco} onChange={e=>setForm({...form,banco:e.target.value})} placeholder="Ej: BCP, Interbank…"/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Monto prestado (S/)</label><input type="number" step="0.01" value={form.montoPrestado} onChange={e=>setForm({...form,montoPrestado:e.target.value})}/></div>
          <div className="form-group"><label>Fecha de desembolso</label><input type="date" value={form.fechaDesembolso} onChange={e=>setForm({...form,fechaDesembolso:e.target.value})}/></div>
        </div>
        {!form.editId&&<><div className="form-row">
          <div className="form-group"><label>N° de cuotas</label><input type="number" min="1" value={form.nCuotas} onChange={e=>setForm({...form,nCuotas:e.target.value})}/></div>
          <div className="form-group"><label>Monto de cada cuota (S/)</label><input type="number" step="0.01" value={form.montoCuota} onChange={e=>setForm({...form,montoCuota:e.target.value})}/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Vence la primera cuota</label><input type="date" value={form.primeraCuota} onChange={e=>setForm({...form,primeraCuota:e.target.value})}/></div>
          <div className="form-group"><label>TEA % (opcional)</label><input type="number" step="0.01" value={form.tasa} onChange={e=>setForm({...form,tasa:e.target.value})}/></div>
        </div>
        {totalPagar(form)>0&&<div className="info-box" style={{fontSize:12}}>Se crearán <strong>{Math.floor(+form.nCuotas||0)}</strong> cuotas mensuales (el mismo día de cada mes) por un total de <strong>{fm(totalPagar(form))}</strong>{+form.montoPrestado>0?" · intereses y costos aprox. "+fm(totalPagar(form)-form.montoPrestado):""}. Después puedes cambiar la fecha o el monto de cada una.</div>}</>}
        {form.editId&&<div className="form-group"><label>TEA % (opcional)</label><input type="number" step="0.01" value={form.tasa} onChange={e=>setForm({...form,tasa:e.target.value})}/></div>}
        <div className="form-group"><label>Nota (opcional)</label><input value={form.nota} onChange={e=>setForm({...form,nota:e.target.value})} placeholder="Ej: para compra de máquinas"/></div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setForm(null)}>Cancelar</button><button className="btn btn-primary" disabled={guardando} onClick={guardar}>{guardando?"Guardando…":"Guardar"}</button></div>
      </div></div>}
      {pago&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}><h3 style={{margin:0}}>Pagar cuota {pago.q.nro}</h3><CloseBtn onClick={()=>setPago(null)}/></div>
        <div className="info-box" style={{fontSize:12}}>Vencía el {fechaDMY(pago.q.fechaVenc)} · cuota de {fm(pago.q.monto)}</div>
        <div className="form-row">
          <div className="form-group"><label>Fecha de pago</label><input type="date" value={pago.fecha} onChange={e=>setPago({...pago,fecha:e.target.value})}/></div>
          <div className="form-group"><label>Monto pagado (S/)</label><input type="number" step="0.01" value={pago.monto} onChange={e=>setPago({...pago,monto:e.target.value})}/></div>
        </div>
        <div className="form-group"><label>Comentario (opcional)</label><input value={pago.nota} onChange={e=>setPago({...pago,nota:e.target.value})} placeholder="Ej: pagado por transferencia"/></div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setPago(null)}>Cancelar</button><button className="btn btn-primary" onClick={confirmarPago}>Confirmar pago</button></div>
      </div></div>}
      {edQ&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}><h3 style={{margin:0}}>Cuota {edQ.q.nro}</h3><CloseBtn onClick={()=>setEdQ(null)}/></div>
        <div className="form-row">
          <div className="form-group"><label>Vence</label><input type="date" value={edQ.fechaVenc} onChange={e=>setEdQ({...edQ,fechaVenc:e.target.value})}/></div>
          <div className="form-group"><label>Monto (S/)</label><input type="number" step="0.01" value={edQ.monto} onChange={e=>setEdQ({...edQ,monto:e.target.value})}/></div>
        </div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setEdQ(null)}>Cancelar</button><button className="btn btn-primary" onClick={guardarCuota}>Guardar</button></div>
      </div></div>}
    </div>
  );
}
// ─── Boletas diarias sin nombre (clientes varios): el total vendido de cada día se parte en boletas de hasta el tope (S/ 600 por defecto) ───
const TOPE_BOLETA_DEF=600;
const leerTopeBoleta=()=>{try{const v=+localStorage.getItem("gamatic_tope_boleta");return v>0?v:TOPE_BOLETA_DEF;}catch(_){return TOPE_BOLETA_DEF;}};
function partirBoletas(monto,tope){
  const m=Math.round((+monto||0)*100);const t=Math.round((+tope||TOPE_BOLETA_DEF)*100);
  if(m<=0||t<=0)return[];
  const out=[];let r=m;while(r>0){const x=Math.min(r,t);out.push(x/100);r-=x;}
  return out;
}
// Ventas de cada día por zona: Atento (máquinas con POS) + cobranzas (máquinas sin POS)
function ventasPorDiaZona(d){
  const maq=new Map((d.maquinas||[]).map(m=>[m.id,m]));
  const prods=new Map((d.productos||[]).map(p=>[p.id,p.nombre]));
  const M={};
  const get=(f,mid)=>{const m=maq.get(mid);if(!m||!f)return null;const z=zonaDe(m);const k=f+"|"+z;return (M[k]=M[k]||{fecha:f,zona:z,monto:0,maqs:new Set(),items:{},resC:0});};
  // Ventas reales de cada día (una fila por venta con su producto): así cada día suma solo lo vendido ese día
  const conVentas=new Set();
  (d.ventas||[]).forEach(v=>{
    const ing=+v.ingreso||0;if(!(ing>0))return;
    const x=get(String(v.fecha||"").slice(0,10),v.maquinaId);if(!x)return;
    conVentas.add(v.maquinaId);
    const ingC=Math.round(ing*100);const cant=Math.max(1,Math.round(+v.cantidad||1));
    const unitC=Math.round(ingC/cant);
    const nom=String(v.productoNombre||prods.get(v.productoId)||"Producto sin identificar").trim();
    const k=nom+"|"+unitC;const it=(x.items[k]=x.items[k]||{nombre:nom,unitC,cant:0});it.cant+=cant;
    x.resC+=ingC-unitC*cant;x.monto+=ing;x.maqs.add(v.maquinaId);
  });
  // Máquinas con reportes de Atento pero sin ventas detalladas: se usa el total del reporte (aproximado)
  (d.ventasAtento||[]).forEach(v=>{if(conVentas.has(v.maquinaId))return;const x=get(v.fecha,v.maquinaId);if(!x)return;const t=(+v.totalIngreso>0?+v.totalIngreso:(+v.ingresoEfectivo||0)+(+v.ingresoYape||0)+(+v.ingresoTarjeta||0));if(!(t>0))return;x.monto+=t;x.resC+=Math.round(t*100);x.maqs.add(v.maquinaId);});
  // Máquinas sin POS: lo cobrado
  (d.cobranzas||[]).forEach(c=>{const m=maq.get(c.maquinaId);if(!m||m.conPos)return;const monto=+c.monto||0;if(!(monto>0))return;const x=get(c.fecha,c.maquinaId);if(!x)return;x.monto+=monto;x.resC+=Math.round(monto*100);x.maqs.add(c.maquinaId);});
  return Object.values(M).map(x=>({...x,monto:Math.round(x.monto*100)/100,nMaq:x.maqs.size,id:"bd-"+x.fecha+"-"+x.zona}));
}
// Reparte los productos de un día en boletas de hasta el tope (sin partir una unidad). Devuelve [{lineas:[{nombre,cant,unitC,c}],c}]
function repartirBoletasItems(items,resC,tope){
  const cap=Math.round((+tope||TOPE_BOLETA_DEF)*100);const out=[];let cur={lineas:[],c:0};
  const cerrar=()=>{if(cur.c>0)out.push(cur);cur={lineas:[],c:0};};
  const lista=Object.values(items||{}).filter(it=>it.cant>0&&it.unitC>0).sort((a,b)=>a.nombre.localeCompare(b.nombre,"es"));
  lista.forEach(it=>{let u=it.cant;
    while(u>0){
      const fit=Math.floor((cap-cur.c)/it.unitC);
      if(fit<=0){
        if(cur.c>0){cerrar();continue;}
        cur.lineas.push({nombre:it.nombre,cant:1,unitC:it.unitC,c:it.unitC});cur.c+=it.unitC;u--;cerrar();continue; // una unidad que sola pasa el tope
      }
      const take=Math.min(u,fit);cur.lineas.push({nombre:it.nombre,cant:take,unitC:it.unitC,c:take*it.unitC});cur.c+=take*it.unitC;u-=take;
    }});
  let r=Math.round(resC||0);
  while(r>0){const room=cap-cur.c;if(room<=0){cerrar();continue;}const t=Math.min(room,r);cur.lineas.push({nombre:"Otras ventas del día (sin detalle de producto)",cant:1,unitC:t,c:t,resto:true});cur.c+=t;r-=t;}
  cerrar();return out;
}
function BoletasDiarias({data,dataAll=null,save,del,sesionUsuario=null}){
  const hoy=ahoraLocal().fecha;const ayer=sumarDias(hoy,-1);
  const [tope,setTopeSt]=useState(leerTopeBoleta());
  const setTope=(v)=>{setTopeSt(v);try{localStorage.setItem("gamatic_tope_boleta",String(v));}catch(_){/* nada */}};
  const [desde,setDesde]=useState(sumarDias(hoy,-30));
  const [hasta,setHasta]=useState(ayer);
  const [ver,setVer]=useState("pend"); // pend | todas
  const [dlg,setDlg]=useState(null);
  const fm=(n)=>"S/ "+(+n||0).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2});
  const zonaAct=data.zonaActual?data.zonaActual.nombre:null;
  const regs=new Map((data.boletasDiarias||[]).map(r=>[r.id,r]));
  const filas=ventasPorDiaZona(dataAll||data).filter(x=>(!zonaAct||x.zona===zonaAct)&&x.fecha>=desde&&x.fecha<=hasta).sort((a,b)=>b.fecha.localeCompare(a.fecha)||a.zona.localeCompare(b.zona))
    .map(x=>{const r=regs.get(x.id);const bols=repartirBoletasItems(x.items,x.resC,tope);const partes=bols.length?bols.map(b=>b.c/100):partirBoletas(x.monto,tope);return{...x,r,bols,partes,emitida:!!(r&&r.emitida),cambio:!!(r&&r.emitida&&Math.abs((+r.monto||0)-x.monto)>0.005)};});
  const lista=ver==="pend"?filas.filter(f=>!f.emitida||f.cambio):filas;
  const pend=filas.filter(f=>!f.emitida);
  const totPend=pend.reduce((a,f)=>a+f.monto,0);
  const nBolPend=pend.reduce((a,f)=>a+f.partes.length,0);
  const igv=(m)=>Math.round((m-m/1.18)*100)/100;
  const marcar=async()=>{
    const f=dlg.f;
    await save("boletasDiarias",f.id,{id:f.id,fecha:f.fecha,zona:f.zona,monto:f.monto,nBoletas:f.partes.length,emitida:true,series:dlg.series.trim(),fechaEmision:dlg.fechaEmision||hoy,emitidoPor:sesionUsuario?.nombre||"",nota:dlg.nota||""});
    setDlg(null);notificar("Boletas del "+fechaDMY(f.fecha)+" marcadas como emitidas");
  };
  const deshacer=async(f)=>{if(!window.confirm("¿Marcar estas boletas como NO emitidas?"))return;await del("boletasDiarias",f.id);};
  // Reporte: una fila por boleta de los días que se ven en la lista (por emitir o todas, según el filtro)
  const reporteFilas=()=>{
    const r=[];
    lista.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)||a.zona.localeCompare(b.zona)).forEach(f=>f.partes.forEach((p,i)=>r.push({
      fecha:f.fecha,zona:f.zona,bol:(i+1)+" de "+f.partes.length,valor:Math.round(p/1.18*100)/100,igv:igv(p),total:p,
      estado:f.emitida?(f.cambio?"Emitida (cambió el monto)":"Emitida"):"Pendiente",serie:(f.r&&f.r.series)||"",emision:(f.r&&f.r.fechaEmision)||""})));
    return r;
  };
  const tituloReporte=()=>"Rango de ventas: "+fechaDMY(desde)+" al "+fechaDMY(hasta)+(zonaAct?" · Zona: "+zonaAct:"")+" · "+(ver==="pend"?"Solo por emitir":"Todos los días")+" · Tope por boleta S/ "+(+tope).toFixed(2);
  const excel=async()=>{
    try{
      const X=await cargarXLSX();const rows=reporteFilas();
      if(!rows.length){notificar("No hay boletas en este rango","error");return;}
      const n=rows.length;const sv=rows.reduce((a,r)=>a+r.valor,0),si=rows.reduce((a,r)=>a+r.igv,0),st=rows.reduce((a,r)=>a+r.total,0);
      const r2=(x)=>Math.round(x*100)/100;
      const aoa=[["Reporte de boletas diarias — clientes varios (sin nombre)"],[tituloReporte()],[],["Fecha de venta","Zona","Boleta del día","Valor de venta","IGV 18%","Total","Cliente","Estado","Serie y número","Fecha de emisión"]];
      rows.forEach(r=>aoa.push([fechaDMY(r.fecha),r.zona,r.bol,r.valor,r.igv,r.total,"CLIENTES VARIOS",r.estado,r.serie,r.emision?fechaDMY(r.emision):""]));
      aoa.push([]);
      aoa.push(["TOTAL",n+" boletas","",{t:"n",v:r2(sv),f:"SUM(D5:D"+(4+n)+")"},{t:"n",v:r2(si),f:"SUM(E5:E"+(4+n)+")"},{t:"n",v:r2(st),f:"SUM(F5:F"+(4+n)+")"}]);
      const ws=X.utils.aoa_to_sheet(aoa);
      ws["!cols"]=[{wch:14},{wch:14},{wch:14},{wch:14},{wch:11},{wch:11},{wch:18},{wch:24},{wch:24},{wch:16}];
      for(let r=5;r<=6+n;r++)["D","E","F"].forEach(c=>{if(ws[c+r])ws[c+r].z="#,##0.00";});
      const dias=[["Fecha de venta","Zona","Vendido (con IGV)","N.º de boletas","Estado","Serie y número"]];
      lista.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)||a.zona.localeCompare(b.zona)).forEach(f=>dias.push([fechaDMY(f.fecha),f.zona,f.monto,f.partes.length,f.emitida?(f.cambio?"Emitida (cambió el monto)":"Emitida"):"Pendiente",(f.r&&f.r.series)||""]));
      const ws2=X.utils.aoa_to_sheet(dias);ws2["!cols"]=[{wch:14},{wch:14},{wch:18},{wch:14},{wch:24},{wch:24}];
      const det=[["Fecha de venta","Zona","Boleta","Producto","Cantidad","Precio unit. (con IGV)","Importe"]];
      lista.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)||a.zona.localeCompare(b.zona)).forEach(f=>(f.bols||[]).forEach((b,i)=>b.lineas.forEach(l=>det.push([fechaDMY(f.fecha),f.zona,(i+1)+" de "+f.bols.length,l.nombre,l.resto?"":l.cant,l.resto?"":l.unitC/100,l.c/100]))));
      const ws3=X.utils.aoa_to_sheet(det);ws3["!cols"]=[{wch:14},{wch:14},{wch:10},{wch:46},{wch:10},{wch:20},{wch:12}];
      const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,"Boletas");X.utils.book_append_sheet(wb,ws2,"Resumen por día");X.utils.book_append_sheet(wb,ws3,"Detalle por producto");
      X.writeFile(wb,"boletas_diarias_"+desde+"_"+hasta+".xlsx");
      notificar("Reporte de Excel descargado");
    }catch(err){notificar("No se pudo crear el Excel: "+(err.message||err),"error");}
  };
  const imprimir=()=>{
    const rows=reporteFilas();
    if(!rows.length){notificar("No hay boletas en este rango","error");return;}
    const w=window.open("","_blank");
    if(!w){notificar("Permite las ventanas emergentes del navegador para imprimir","error");return;}
    const e=escHtml,m2=(x)=>(+x||0).toFixed(2);
    const sv=rows.reduce((a,r)=>a+r.valor,0),si=rows.reduce((a,r)=>a+r.igv,0),st=rows.reduce((a,r)=>a+r.total,0);
    const tr=rows.map(r=>"<tr><td>"+e(fechaDMY(r.fecha))+"</td><td>"+e(r.zona)+"</td><td>"+e(r.bol)+"</td><td class='n'>"+m2(r.valor)+"</td><td class='n'>"+m2(r.igv)+"</td><td class='n'><strong>"+m2(r.total)+"</strong></td><td>"+e(r.estado)+"</td><td>"+e(r.serie)+"</td></tr>").join("");
    const html="<!doctype html><html><head><meta charset='utf-8'><title>Boletas diarias</title><style>body{font-family:Arial,sans-serif;font-size:12px;margin:24px;color:#111}h1{font-size:18px;margin:0 0 4px}p{margin:0 0 12px;color:#555}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:5px 7px;text-align:left}th{background:#f1f1f1}.n{text-align:right}tfoot td{font-weight:700;background:#f7f7f7}@media print{body{margin:10mm}}</style></head><body>"
      +"<h1>Reporte de boletas diarias — clientes varios (sin nombre)</h1><p>"+e(tituloReporte())+"</p>"
      +"<table><thead><tr><th>Fecha de venta</th><th>Zona</th><th>Boleta</th><th class='n'>Valor de venta</th><th class='n'>IGV 18%</th><th class='n'>Total</th><th>Estado</th><th>Serie y número</th></tr></thead><tbody>"+tr+"</tbody>"
      +"<tfoot><tr><td colspan='3'>TOTAL ("+rows.length+" boletas)</td><td class='n'>"+m2(sv)+"</td><td class='n'>"+m2(si)+"</td><td class='n'>"+m2(st)+"</td><td colspan='2'></td></tr></tfoot></table>"
      +"<p style='margin-top:14px;font-size:11px'>Generado el "+e(fechaDMY(hoy))+" desde GAMATIC.</p></body></html>";
    w.document.write(html);w.document.close();w.focus();setTimeout(()=>{try{w.print();}catch(_){/* nada */}},400);
  };
  return(
    <div>
      <div className="cards">
        <div className="card"><div className="card-label">Días por emitir</div><div className={"card-value "+(pend.length?"amber":"green")}>{pend.length}</div><div className="card-sub">{desde===hasta?"":"en el rango elegido"}</div></div>
        <div className="card"><div className="card-label">Boletas por emitir</div><div className="card-value blue">{nBolPend}</div><div className="card-sub">de hasta {fm(tope)} cada una</div></div>
        <div className="card"><div className="card-label">Monto por emitir</div><div className="card-value">{fm(totPend)}</div><div className="card-sub">valor de venta {fm(totPend/1.18)}</div></div>
        <div className="card"><div className="card-label">IGV (18%) por emitir</div><div className="card-value red">{fm(igv(totPend))}</div></div>
      </div>
      <div className="section">
        <div className="section-header"><h3>Boletas diarias sin nombre</h3><div style={{display:"flex",gap:6,flexWrap:"wrap"}}><button className="btn btn-secondary btn-sm" onClick={excel} disabled={!lista.length}>📊 Reporte Excel</button><button className="btn btn-secondary btn-sm" onClick={imprimir} disabled={!lista.length}>🖨️ Imprimir / PDF</button></div></div>
        <div style={{fontSize:12,color:"var(--muted)",lineHeight:1.6,marginBottom:10}}>Cada día se suma lo vendido por zona y se divide en boletas a «clientes varios» (sin nombre) de hasta el tope. Emítelas en SUNAT (SOL o tu facturador) y aquí marca el día como emitido para llevar el control. Los montos incluyen el IGV de 18%.</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:10,alignItems:"end",marginBottom:12}}>
          <div className="form-group" style={{margin:0}}><label>Tope por boleta (S/)</label><input type="number" min="1" value={tope} onChange={e=>setTope(+e.target.value||TOPE_BOLETA_DEF)}/></div>
          <div className="form-group" style={{margin:0}}><label>Desde</label><input type="date" value={desde} onChange={e=>setDesde(e.target.value)}/></div>
          <div className="form-group" style={{margin:0}}><label>Hasta</label><input type="date" value={hasta} max={hoy} onChange={e=>setHasta(e.target.value)}/></div>
          <div style={{display:"flex",gap:6}}><button className={"btn btn-sm "+(ver==="pend"?"btn-primary":"btn-secondary")} onClick={()=>setVer("pend")}>Por emitir</button><button className={"btn btn-sm "+(ver==="todas"?"btn-primary":"btn-secondary")} onClick={()=>setVer("todas")}>Todos</button></div>
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>Fecha</th>{!zonaAct&&<th>Zona</th>}<th>Vendido (con IGV)</th><th>Valor de venta</th><th>IGV 18%</th><th>Boletas</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {lista.length===0&&<tr><td colSpan={zonaAct?7:8} style={{padding:24,textAlign:"center",color:"var(--muted)"}}>{ver==="pend"?"✅ No hay días pendientes en este rango.":"Sin ventas en este rango."}</td></tr>}
            {lista.map(f=>(<tr key={f.id}>
              <td><strong>{fechaDMY(f.fecha)}</strong></td>{!zonaAct&&<td>{f.zona}</td>}
              <td><strong>{fm(f.monto)}</strong><div style={{fontSize:10,color:"var(--muted)"}}>{f.nMaq} máquina(s)</div></td>
              <td>{fm(f.monto/1.18)}</td><td>{fm(igv(f.monto))}</td>
              <td style={{fontSize:12}}>{f.partes.length} × <span style={{color:"var(--muted)"}}>{f.partes.map(p=>p.toFixed(2)).join(" + ")}</span></td>
              <td>{f.emitida?(f.cambio?<span className="badge amber" title={"Se emitió por "+fm(f.r.monto)}>Emitida, pero cambió a {fm(f.monto)}</span>:<span className="badge green">Emitida</span>):<span className={"badge "+(f.fecha<sumarDias(hoy,-2)?"red":"amber")}>Por emitir</span>}{f.r?.series&&<div style={{fontSize:10,color:"var(--muted)",marginTop:2}}>{f.r.series}</div>}</td>
              <td style={{whiteSpace:"nowrap"}}>{f.emitida&&!f.cambio?<button className="btn btn-secondary btn-sm" onClick={()=>deshacer(f)}>Deshacer</button>:<button className="btn btn-primary btn-sm" onClick={()=>setDlg({f,series:f.r?.series||"",fechaEmision:hoy,nota:""})}>🧾 Detalle / ✓ Ya emití</button>}</td></tr>))}
          </tbody>
        </table></div>
      </div>
      {dlg&&<div className="modal-overlay"><div className="modal" style={{maxHeight:"92vh",overflowY:"auto",maxWidth:620}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}><h3 style={{margin:0}}>Boletas del {fechaDMY(dlg.f.fecha)}{!zonaAct?" · "+dlg.f.zona:""}</h3><CloseBtn onClick={()=>setDlg(null)}/></div>
        <div style={{fontSize:12,color:"var(--muted)",marginBottom:8}}>Emite {dlg.f.partes.length===1?"esta boleta":"estas "+dlg.f.partes.length+" boletas"} en SOL a <strong>clientes varios (sin nombre)</strong>. Usa estos montos tal cual; suman lo vendido ese día ({fm(dlg.f.monto)}).</div>
        <div className="table-wrap"><table>
          <thead><tr><th>Boleta</th><th>Valor de venta</th><th>IGV 18%</th><th>Total</th></tr></thead>
          <tbody>{dlg.f.partes.map((p,i)=>(<tr key={i}><td>{i+1} de {dlg.f.partes.length}</td><td>{(p/1.18).toFixed(2)}</td><td>{igv(p).toFixed(2)}</td><td><strong>{p.toFixed(2)}</strong></td></tr>))}
            {dlg.f.partes.length>1&&<tr style={{borderTop:"1px solid var(--border)",fontWeight:700}}><td>Total del día</td><td>{(dlg.f.monto/1.18).toFixed(2)}</td><td>{igv(dlg.f.monto).toFixed(2)}</td><td>{dlg.f.monto.toFixed(2)}</td></tr>}</tbody>
        </table></div>
        {(dlg.f.bols||[]).length>0&&<div style={{margin:"10px 0"}}>
          <div style={{fontSize:12,fontWeight:700,marginBottom:4}}>🧾 Qué poner en cada boleta (productos, cantidad y precio con IGV)</div>
          {dlg.f.bols.map((b,i)=>(<div key={i} style={{border:"1px solid var(--border)",borderRadius:8,marginBottom:8,overflow:"hidden"}}>
            <div style={{background:"rgba(0,0,0,.04)",padding:"5px 10px",fontSize:12,fontWeight:700,display:"flex",justifyContent:"space-between"}}><span>Boleta {i+1} de {dlg.f.bols.length}</span><span>{fm(b.c/100)}</span></div>
            <table style={{width:"100%",fontSize:12}}><thead><tr><th>Producto</th><th style={{width:50}}>Cant.</th><th style={{width:80}}>P. unit.</th><th style={{width:80}}>Importe</th></tr></thead>
              <tbody>{b.lineas.map((l,j)=>(<tr key={j}><td>{l.nombre}</td><td>{l.resto?"—":l.cant}</td><td>{l.resto?"—":(l.unitC/100).toFixed(2)}</td><td>{(l.c/100).toFixed(2)}</td></tr>))}</tbody></table>
          </div>))}
          <div style={{fontSize:11,color:"var(--muted)"}}>Si prefieres una sola línea por boleta: <strong>Venta de productos varios (máquinas expendedoras) {fechaDMY(dlg.f.fecha)}</strong> · cantidad 1 · el total de cada boleta.</div>
        </div>}
        {!(dlg.f.bols||[]).length&&<div style={{fontSize:11,color:"var(--muted)",margin:"6px 0 10px"}}>Descripción sugerida del ítem: <strong>Venta de productos varios (máquinas expendedoras) {fechaDMY(dlg.f.fecha)}</strong> · cantidad 1.</div>}
        <div className="form-row">
          <div className="form-group"><label>Fecha de emisión</label><input type="date" value={dlg.fechaEmision} onChange={e=>setDlg({...dlg,fechaEmision:e.target.value})}/></div>
          <div className="form-group"><label>Serie y números (opcional)</label><input value={dlg.series} onChange={e=>setDlg({...dlg,series:e.target.value})} placeholder="Ej: B001-120 al B001-122"/></div>
        </div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setDlg(null)}>Cancelar</button><button className="btn btn-primary" onClick={marcar}>Marcar como emitidas</button></div>
      </div></div>}
    </div>
  );
}
const fechaDMY=(iso)=>{const p=String(iso||"").split("-");return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:String(iso||"");};
function ConciliacionNiubiz({data,save,del,sesionUsuario=null,dataAll=null}){
  const [repRaw,setRep]=useState(null);
  const [repId,setRepId]=useState(null);
  const [nombreArch,setNombreArch]=useState("");
  const [error,setError]=useState("");
  const [leyendo,setLeyendo]=useState(false);
  const [atento,setAtento]=useState(null);
  const [filtro,setFiltro]=useState("dif");
  const [maqF,setMaqF]=useState("todas");
  const tarifa0=leerTarifaPOS();
  const reportes=(data.niubizReportes||[]).slice().sort((a,b)=>String(b.desde||"").localeCompare(String(a.desde||"")));
  const fechasReg=[...new Set(reportes.flatMap(r=>r.fechasAbono||[]))].sort();
  const faltan=(()=>{const o=[];if(fechasReg.length<2)return o;let d=fechasReg[0],g=0;while(d<fechasReg[fechasReg.length-1]&&g++<400){if(!fechasReg.includes(d))o.push(d);d=sumarDias(d,1);}return o;})();
  const filaARep=(rows)=>{
    const n=(v)=>+v||0;
    const mapa=(r)=>({item:r.item,comercio:r.comercio||"",fecha:r.fecha||"",hora:r.hora||"",tipo:r.tipo||"",tarjeta:r.tarjeta||"",tipoTarjeta:r.tipoTarjeta||"",origen:r.origen||"",marca:r.marca||"",importe:n(r.importe),comision:n(r.comision),igv:n(r.igv),depositado:n(r.depositado),terminal:r.terminal||"",aut:r.aut||"",fechaDep:r.fechaDep||"",idOp:r.idOperacion||""});
    return{ops:rows.filter(r=>!r.esCargo).map(mapa),cargos:rows.filter(r=>r.esCargo).map(mapa),periodo:{}};
  };
  const cargarOps=async(id)=>{
    let todo=[],desde=0;
    for(;;){
      const {data:rows,error:er}=await supabase.from("niubiz_operaciones").select("*").eq("reporte_id",id).order("item",{ascending:true}).range(desde,desde+999);
      if(er)throw er;todo=todo.concat(rows||[]);if(!rows||rows.length<1000)break;desde+=1000;
    }
    return toCamel(todo);
  };
  const ver=async(r)=>{
    setError("");setLeyendo(true);setAtento(null);
    try{const rows=await cargarOps(r.id);setRep(filaARep(rows));setRepId(r.id);setNombreArch(r.archivo||"");setFiltro("dif");setMaqF("todas");}
    catch(err){setError("No se pudo abrir el reporte: "+(err.message||err));}
    setLeyendo(false);
  };
  const verTodos=async()=>{
    setError("");setLeyendo(true);setAtento(null);
    try{
      let ops=[],cargos=[];
      for(const r of reportes){const x=filaARep(await cargarOps(r.id));ops=ops.concat(x.ops);cargos=cargos.concat(x.cargos);}
      setRep({ops,cargos,periodo:{}});setRepId("todos");setNombreArch("Todos los reportes registrados ("+reportes.length+")");setFiltro("dif");setMaqF("todas");
    }catch(err){setError("No se pudo abrir: "+(err.message||err));}
    setLeyendo(false);
  };
  const eliminar=async(r)=>{
    if(!window.confirm("¿Eliminar el reporte de abonos del "+fechaDMY(r.desde)+(r.hasta&&r.hasta!==r.desde?" al "+fechaDMY(r.hasta):"")+"? Sus fechas quedarán libres para volver a subirlo."))return;
    try{
      const {error:er}=await supabase.from("niubiz_operaciones").delete().eq("reporte_id",r.id);if(er)throw er;
      await del("niubizReportes",r.id);
      if(repId===r.id){setRep(null);setRepId(null);setNombreArch("");}
      notificar("Reporte eliminado");
    }catch(err){setError("No se pudo eliminar: "+(err.message||err));}
  };
  const subir=async(e)=>{
    const f=e.target.files?.[0];e.target.value="";if(!f)return;
    setError("");setLeyendo(true);setAtento(null);
    let idNuevo=null;
    try{
      const r=await leerReporteNiubiz(f);
      if(!r.ops.length&&!r.cargos.length)throw new Error("El reporte no trae movimientos.");
      // Fechas de abono ya registradas
      const rep0=r.fechasAbono.filter(d=>fechasReg.includes(d));
      if(rep0.length){
        const prev=reportes.find(x=>(x.fechasAbono||[]).includes(rep0[0]));
        throw new Error("⛔ Fecha repetida: ya se registró el abono del "+rep0.slice(0,5).map(fechaDMY).join(", ")+(rep0.length>5?"…":"")+(prev?" (subido el "+fechaDMY(prev.fechaSubida)+" por "+(prev.subidoPor||"—")+")":"")+". No se volvió a registrar. Si quieres reemplazarlo, elimina primero ese reporte en el historial.");
      }
      // Operaciones ya registradas (por ID de operación de Niubiz)
      const ids=[...r.ops,...r.cargos].map(x=>x.idOp).filter(Boolean);
      for(let k=0;k<ids.length;k+=150){
        const {data:ya,error:er}=await supabase.from("niubiz_operaciones").select("id_operacion").in("id_operacion",ids.slice(k,k+150)).limit(1);
        if(er)throw er;
        if(ya&&ya.length)throw new Error("⛔ Operaciones repetidas: este archivo trae operaciones de Niubiz que ya están registradas en otro reporte. No se registró.");
      }
      const id=uid();idNuevo=id;const ahora=ahoraLocal();
      const todas=[...r.ops.map(o=>({...o,esCargo:false})),...r.cargos.map(o=>({...o,esCargo:true}))];
      const filas=todas.map((o,k)=>({id:id+"-"+k,reporte_id:id,es_cargo:o.esCargo,item:o.item,id_operacion:o.idOp||null,comercio:o.comercio,fecha:o.fecha||null,hora:o.hora,tipo:o.tipo,tarjeta:o.tarjeta,tipo_tarjeta:o.tipoTarjeta,origen:o.origen,marca:o.marca,importe:o.importe,comision:o.comision,igv:o.igv,depositado:o.depositado,terminal:o.terminal,aut:o.aut,fecha_dep:o.fechaDep||null}));
      await save("niubizReportes",id,{id,archivo:f.name,desde:r.periodo.desde||r.fechasAbono[0]||null,hasta:r.periodo.hasta||r.fechasAbono[r.fechasAbono.length-1]||null,fechasAbono:r.fechasAbono,nOps:r.ops.length,nCargos:r.cargos.length,totalImporte:+r.ops.reduce((t,o)=>t+o.importe,0).toFixed(2),totalComision:+r.ops.reduce((t,o)=>t+o.comision,0).toFixed(2),totalIgv:+r.ops.reduce((t,o)=>t+o.igv,0).toFixed(2),subidoPor:sesionUsuario?.nombre||"",fechaSubida:ahora.fecha,horaSubida:ahora.hora.slice(0,5)});
      for(let k=0;k<filas.length;k+=200){const {error:er}=await supabase.from("niubiz_operaciones").insert(filas.slice(k,k+200));if(er)throw er;}
      setRep(r);setRepId(id);setNombreArch(f.name);setFiltro("dif");setMaqF("todas");
      {const zc=zonaDeComercio(dAll);const cnt={};r.ops.forEach(o=>{const z=zc(o.comercio)||"sin máquina";cnt[z]=(cnt[z]||0)+1;});
       notificar("Reporte registrado y separado por zona: "+Object.entries(cnt).map(([z,n])=>z+" "+n).join(" · "));}
      notificar("Reporte registrado: abonos del "+fechaDMY(r.fechasAbono[0])+(r.fechasAbono.length>1?" al "+fechaDMY(r.fechasAbono[r.fechasAbono.length-1]):""));
    }catch(err){
      setError(err.message||"No se pudo leer el archivo");
      if(idNuevo){try{await supabase.from("niubiz_operaciones").delete().eq("reporte_id",idNuevo);await del("niubizReportes",idNuevo);}catch(_){}}
      setRep(null);setRepId(null);
    }
    setLeyendo(false);
  };
  // El reporte de Niubiz es general: cada operación se asigna a su zona por el código de comercio
  const dAll=dataAll||data;
  const zonaDeCom=useMemo(()=>zonaDeComercio(dAll),[dAll.ventasAtento,dAll.maquinas]);
  const zonaAct=data.zonaActual?data.zonaActual.nombre:null;
  const repBase=useMemo(()=>{
    if(!repRaw)return null;if(!zonaAct)return repRaw;
    const ok=(o)=>zonaDeCom(o.comercio)===zonaAct;
    return{...repRaw,ops:repRaw.ops.filter(ok),cargos:repRaw.cargos.filter(ok)};
  },[repRaw,zonaAct,zonaDeCom]);
  // Fechas de abono del reporte: se pueden ver por separado o combinadas (lo que debió llegar a la cuenta)
  const [fechasSel,setFechasSel]=useState([]); // vacío = todas
  useEffect(()=>{setFechasSel([]);},[repRaw]);
  const kAbono=(o)=>o.fechaDep||o.fecha||"";
  const porAbono=useMemo(()=>{
    if(!repBase)return [];const m={};
    const g=(d)=>(m[d]=m[d]||{fecha:d,n:0,imp:0,com:0,cargos:0,dep:0});
    repBase.ops.forEach(o=>{const x=g(kAbono(o));x.n++;x.imp+=o.importe;x.com+=(+o.comision||0)+(+o.igv||0);x.dep+=o.depositado;});
    repBase.cargos.forEach(c=>{const x=g(kAbono(c));x.cargos+=c.depositado;x.dep+=c.depositado;});
    return Object.values(m).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  },[repBase]);
  const rep=useMemo(()=>{
    if(!repBase)return null;if(!fechasSel.length)return repBase;
    const ok=(o)=>fechasSel.includes(kAbono(o));
    return{...repBase,ops:repBase.ops.filter(ok),cargos:repBase.cargos.filter(ok)};
  },[repBase,fechasSel]);
  const resZona=useMemo(()=>{
    if(!repRaw)return null;const o={};
    repRaw.ops.forEach(x=>{const z=zonaDeCom(x.comercio)||"Sin máquina";const a=(o[z]=o[z]||{n:0,imp:0,com:0});a.n++;a.imp+=x.importe;a.com+=x.comision+x.igv;});
    return o;
  },[repRaw,zonaDeCom]);
  const fechas=rep?rep.ops.map(o=>o.fecha).filter(Boolean).sort():[];
  const fMin=fechas[0],fMax=fechas[fechas.length-1];
  useEffect(()=>{
    if(!rep||!fMin)return;let vivo=true;setAtento(null);
    cargarPagosAtento(fMin,fMax).then(r=>{if(vivo)setAtento(r);}).catch(()=>{if(vivo)setAtento([]);});
    return()=>{vivo=false;};
  },[rep,fMin,fMax]);
  // Código de comercio → máquina (lo trae cada reporte de Atento)
  const maqPorComercio={};
  (data.ventasAtento||[]).forEach(v=>{if(v.comercio&&v.maquinaId&&!maqPorComercio[String(v.comercio).trim()])maqPorComercio[String(v.comercio).trim()]=v.maquinaId;});
  const maqDe=(id)=>(data.maquinas||[]).find(m=>m.id===id);
  const maqDeFecha=maquinaDeComercioFecha(data);
  const ubicDe=(mid)=>{const u=maqDe(mid)?.ubicacion;return u?"📍 "+u:"";};
  const nombreMaq=(com)=>{const m=maqDe(maqPorComercio[com]);return m?String(m.nombre).trim():"Comercio "+com;};
  const res=useMemo(()=>{
    if(!rep||!atento)return null;
    const mins=(h)=>{const p=String(h||"").split(":");return p.length>=2?(+p[0])*60+(+p[1]):null;};
    const diasConAtento=new Set(atento.map(t=>t.maquinaId+"|"+t.fecha));
    const pool={};
    atento.filter(t=>esPagoElectronico(t.pago)).forEach(t=>{(pool[t.maquinaId+"|"+t.fecha]=pool[t.maquinaId+"|"+t.fecha]||[]).push({...t,usada:false});});
    const filas=rep.ops.map(o=>{
      const mid=maqDeFecha(o.comercio,o.fecha)||maqPorComercio[o.comercio]||null;
      const m=maqDe(mid);
      // Contrato: nacional 3.45% (VISA/MC/UPI); foránea 3.99% VISA/UPI y 4.13% MC; más S/ 0.15 por operación (sin IGV)
      const tarifa=tarifaPOS(m||{conPos:true});
      const tasaOp=(!o.origen||o.origen==="N")?tarifa.tasa:(o.marca==="MC"?tarifa.tasaForaneaMc:tarifa.tasaForaneaVisa);
      const pactada=Math.round((o.importe*tasaOp/100+tarifa.fijo)*100)/100;
      const sistema=comisionOp(o.importe,tarifa);
      let estado="soloNiubiz";
      if(!mid)estado="sinMaquina";
      else if(!diasConAtento.has(mid+"|"+o.fecha))estado="sinAtento";
      else{
        const lst=pool[mid+"|"+o.fecha]||[];const mo=mins(o.hora);
        let best=null,bd=1e9;
        lst.forEach(t=>{if(t.usada||Math.abs(t.valor-o.importe)>0.011)return;const mt=mins(t.hora);const d=(mo==null||mt==null)?0:Math.abs(mt-mo);if(d<=10&&d<bd){best=t;bd=d;}});
        if(best){best.usada=true;estado="ok";}
      }
      const difCom=o.comision-pactada;
      const igvAlto=o.igv>o.comision*tarifa.igv/100+0.011;
      const depDistinto=Math.abs(o.depositado-(o.importe-o.comision-o.igv))>0.011;
      return{...o,mid,maquina:m?String(m.nombre).trim():"Comercio "+o.comercio,pactada,sistema,difCom,comDistinta:Math.abs(difCom)>0.011,igvAlto,depDistinto,costoReal:o.comision+o.igv,estado};
    });
    const soloAtento=[];
    Object.entries(pool).forEach(([k,l])=>{
      const [mid,fecha]=k.split("|");
      if(!rep.ops.some(o=>maqDeFecha(o.comercio,o.fecha)===mid&&o.fecha===fecha))return; // día sin operaciones en el reporte: no se compara
      l.filter(t=>!t.usada).forEach(t=>soloAtento.push({mid,fecha,hora:t.hora,valor:t.valor,pago:t.pago,maquina:String(maqDe(mid)?.nombre||mid).trim()}));
    });
    return{filas,soloAtento};
  },[rep,atento,data.maquinas,data.ventasAtento,data.contratosPos]);
  const exportar=()=>{
    if(!res)return;
    const rows=[["Ítem","Fecha","Hora","Máquina","Comercio","Terminal","Tarjeta","Tipo","Importe","Comisión Niubiz","IGV","Costo real (con IGV)","% real","Comisión según contrato","Diferencia","Estado"]];
    res.filas.forEach(f=>rows.push([f.item,f.fecha,f.hora,f.maquina,f.comercio,f.terminal,f.tarjeta,f.tipoTarjeta,f.importe.toFixed(2),f.comision.toFixed(2),f.igv.toFixed(2),f.costoReal.toFixed(2),(f.importe?f.costoReal/f.importe*100:0).toFixed(2),f.pactada.toFixed(2),f.difCom.toFixed(2),ETQ_CONC[f.estado]+(f.comDistinta?" · Comisión distinta al contrato":"")+(f.igvAlto?" · IGV mayor al 18%":"")+(f.depDistinto?" · Depósito no cuadra":"")]));
    res.soloAtento.forEach(a=>rows.push(["—",a.fecha,a.hora,a.maquina,"","","","",a.valor.toFixed(2),"","","","","","","Solo en Atento (no está en Niubiz)"]));
    descargarCSV("conciliacion_niubiz_"+(fMin||"")+".csv",rows);
  };
  const ETQ_CONC={ok:"Coincide",soloNiubiz:"Solo en Niubiz",sinAtento:"Falta subir Atento de ese día",sinMaquina:"Comercio sin máquina"};
  const filas=res?res.filas.filter(f=>(maqF==="todas"||f.comercio===maqF)&&(filtro==="todas"||(f.estado!=="ok"&&f.estado!=="sinAtento")||f.comDistinta||(filtro==="dif"&&false))):[];
  const difs=res?res.filas.filter(f=>f.estado==="soloNiubiz"||f.estado==="sinMaquina"||f.comDistinta||f.igvAlto||f.depDistinto):[];
  const lista=!res?[]:(filtro==="todas"?res.filas:difs).filter(f=>maqF==="todas"||f.comercio===maqF);
  const T=res?res.filas.reduce((a,f)=>({n:a.n+1,imp:a.imp+f.importe,com:a.com+f.comision,igv:a.igv+f.igv,pact:a.pact+f.pactada,sis:a.sis+f.sistema}),{n:0,imp:0,com:0,igv:0,pact:0,sis:0}):null;
  const cargosTot=rep?rep.cargos.reduce((s,c)=>s+c.depositado,0):0;
  const mensual=rep?rep.cargos.filter(c=>/mensualidad/i.test(c.tipo)):[];
  const traslados=rep?rep.cargos.filter(c=>/traslado/i.test(c.tipo)):[];
  const porMaq={};
  if(res)res.filas.forEach(f=>{const k=f.comercio;const r=(porMaq[k]=porMaq[k]||{comercio:k,maquina:f.maquina,n:0,imp:0,com:0,igv:0,pact:0,ok:0,solo:0,sinAt:0,dist:0});r.n++;r.imp+=f.importe;r.com+=f.comision;r.igv+=f.igv;r.pact+=f.pactada;if(f.estado==="ok")r.ok++;else if(f.estado==="soloNiubiz"||f.estado==="sinMaquina")r.solo++;else r.sinAt++;if(f.comDistinta||f.igvAlto||f.depDistinto)r.dist++;});
  const filasMaq=Object.values(porMaq).sort((a,b)=>a.maquina.localeCompare(b.maquina,"es",{numeric:true}));
  const bdg=(f)=>f.estado==="ok"?<span className="badge green">Coincide</span>:f.estado==="soloNiubiz"?<span className="badge red">Solo en Niubiz</span>:f.estado==="sinAtento"?<span className="badge amber">Falta Atento</span>:<span className="badge red">Sin máquina</span>;
  return(
    <div>
      <div className="section">
        <div className="section-header"><h3>Subir depósitos Niubiz</h3></div>
        <div style={{fontSize:12,color:"var(--muted)",lineHeight:1.6,marginBottom:12}}>
          Sube el reporte <strong>«Mis depósitos» (detalle)</strong> de Niubiz en Excel o CSV. Es un reporte <strong>general</strong>: puedes subirlo desde cualquier zona y el sistema asigna cada operación a su zona según el <strong>código de comercio</strong> de la máquina. Se <strong>registra</strong> en el sistema (también si es de fechas pasadas) y no deja subir dos veces la misma fecha de abono. El sistema lo cruza con las ventas con tarjeta/QR de Atento por máquina, fecha, hora (±10 min) y monto, y verifica cada cobro contra tu contrato con Niubiz (afiliación 651069989): comisión, IGV y monto depositado.
        </div>
        <label className="btn btn-primary" style={{display:"inline-block",cursor:"pointer"}}>
          {leyendo?"Leyendo…":"📤 Subir depósitos de Niubiz"}
          <input type="file" accept=".xlsx,.xls,.csv" onChange={subir} disabled={leyendo} style={{display:"none"}}/>
        </label>
        {nombreArch&&<span style={{marginLeft:10,fontSize:12,color:"var(--muted)"}}>Mostrando: {nombreArch}</span>}
        {resZona&&(dAll.zonas||[]).length>1&&<div style={{marginTop:12,border:"1px solid rgba(245,158,11,.25)",borderRadius:10,overflow:"hidden",maxWidth:560}}>
          <div style={{padding:"8px 12px",background:"#fffbeb",fontSize:11,fontWeight:700,color:"#b45309",textTransform:"uppercase"}}>Este reporte por zona</div>
          <table style={{width:"100%",fontSize:12}}><thead><tr><th style={{textAlign:"left",padding:"6px 12px"}}>Zona</th><th>Operaciones</th><th>Importe</th><th>Comisión + IGV</th></tr></thead>
            <tbody>{Object.entries(resZona).sort((a,b)=>a[0].localeCompare(b[0])).map(([z,a])=>(<tr key={z} style={z===zonaAct?{background:"rgba(245,158,11,.1)",fontWeight:700}:undefined}><td style={{padding:"6px 12px"}}>{z===zonaAct?"▶ ":""}{z}</td><td style={{textAlign:"center"}}>{a.n}</td><td style={{textAlign:"center"}}>S/ {a.imp.toFixed(2)}</td><td style={{textAlign:"center"}}>S/ {a.com.toFixed(2)}</td></tr>))}</tbody></table>
          <div style={{padding:"6px 12px",fontSize:11,color:"var(--muted)"}}>{zonaAct?"Abajo se muestra solo la zona "+zonaAct+".":"Abajo se muestran todas las zonas."}{resZona["Sin máquina"]?" «Sin máquina»: comercios que aún no están ligados a una máquina (se ligan al subir ventas de Atento).":""}</div>
        </div>}
        {repBase&&porAbono.length>0&&(()=>{
          const sel=fechasSel.length?porAbono.filter(x=>fechasSel.includes(x.fecha)):porAbono;
          const T=sel.reduce((t,x)=>({n:t.n+x.n,imp:t.imp+x.imp,com:t.com+x.com,cargos:t.cargos+x.cargos,dep:t.dep+x.dep}),{n:0,imp:0,com:0,cargos:0,dep:0});
          const toggle=(d)=>setFechasSel(a=>a.includes(d)?a.filter(x=>x!==d):[...a,d]);
          const m2=(n)=>"S/ "+(+n||0).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2});
          return(<div style={{marginTop:14,border:"1px solid var(--border)",borderRadius:10,overflow:"hidden"}}>
            <div style={{padding:"8px 12px",background:"rgba(0,0,0,.03)",display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
              <strong style={{fontSize:12}}>📅 Fechas de abono{zonaAct?" · "+zonaAct:""}</strong>
              <span style={{fontSize:11,color:"var(--muted)"}}>Marca una o varias para ver cada día por separado o combinarlos.</span>
              <button className={"btn btn-sm "+(!fechasSel.length?"btn-primary":"btn-secondary")} onClick={()=>setFechasSel([])}>Todas</button>
            </div>
            <div className="table-wrap"><table style={{fontSize:12}}>
              <thead><tr><th style={{width:34}}></th><th>Fecha de abono</th><th>Operaciones</th><th>Importe vendido</th><th>Comisión + IGV</th><th>Otros cargos</th><th>Debió llegar a tu cuenta</th></tr></thead>
              <tbody>
                {porAbono.map(x=>{const on=!fechasSel.length||fechasSel.includes(x.fecha);return(<tr key={x.fecha} onClick={()=>toggle(x.fecha)} style={{cursor:"pointer",opacity:on?1:.45}}>
                  <td><input type="checkbox" checked={fechasSel.includes(x.fecha)} onChange={()=>toggle(x.fecha)} onClick={e=>e.stopPropagation()}/></td>
                  <td><strong>{x.fecha?fechaDMY(x.fecha):"Sin fecha"}</strong></td><td>{x.n}</td><td>{m2(x.imp)}</td><td style={{color:"var(--red)"}}>-{m2(x.com)}</td><td style={{color:x.cargos?"var(--red)":"var(--muted)"}}>{x.cargos?m2(x.cargos):"—"}</td><td><strong>{m2(x.dep)}</strong></td></tr>);})}
                <tr style={{borderTop:"2px solid var(--border)",fontWeight:800,background:"rgba(16,185,129,.07)"}}>
                  <td></td><td>{fechasSel.length?"Seleccionadas ("+sel.length+")":"Total del reporte"}</td><td>{T.n}</td><td>{m2(T.imp)}</td><td style={{color:"var(--red)"}}>-{m2(T.com)}</td><td>{T.cargos?m2(T.cargos):"—"}</td><td style={{color:"var(--green)",fontSize:14}}>{m2(T.dep)}</td></tr>
              </tbody>
            </table></div>
            <div style={{padding:"6px 12px",fontSize:11,color:"var(--muted)"}}>«Debió llegar a tu cuenta» = lo depositado por Niubiz de esas operaciones, menos mensualidades y otros cargos de esas fechas. Compáralo con tu estado de cuenta. Las tablas de abajo también se filtran por las fechas marcadas.</div>
          </div>);})()}
        {error&&<div style={{marginTop:10,padding:"9px 12px",background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.3)",borderRadius:8,fontSize:12,color:"var(--red)"}}>{/^⛔/.test(error)?"":"⚠️ "}{error}</div>}
        <div style={{marginTop:12,fontSize:12,color:"var(--muted)"}}>
          Contrato aplicado: <strong>{tarifa0.nombre}</strong> — {tarifa0.tasa}% + S/ {tarifa0.fijo.toFixed(2)} por operación (sin IGV), alquiler S/ {tarifa0.mensual.toFixed(2)} al mes, IGV {tarifa0.igv}%. Para cambiarlo ve a <strong>Cobranzas → Contratos POS</strong>.
        </div>
      </div>
      <div className="section">
        <div className="section-header"><h3>Reportes registrados</h3>{reportes.length>1&&<button className="btn btn-secondary btn-sm" onClick={verTodos} disabled={leyendo}>📊 Ver todos juntos</button>}</div>
        {reportes.length===0?<div style={{padding:16,color:"var(--muted)",fontSize:13}}>Aún no has subido reportes.</div>:<>
          <div className="table-wrap"><table>
            <thead><tr><th>Abonos</th><th>Archivo</th><th>Operaciones</th><th>Importe</th><th>Comisión</th><th>Subido</th><th></th></tr></thead>
            <tbody>{reportes.map(r=>(
              <tr key={r.id} style={{background:repId===r.id?"rgba(245,158,11,.08)":"transparent"}}>
                <td><strong>{fechaDMY(r.desde)}{r.hasta&&r.hasta!==r.desde?" al "+fechaDMY(r.hasta):""}</strong></td>
                <td style={{fontSize:11,color:"var(--muted)"}}>{r.archivo}</td><td>{r.nOps}</td><td>{fmt(r.totalImporte)}</td><td>{fmt(r.totalComision)}</td>
                <td style={{fontSize:11,color:"var(--muted)"}}>{fechaDMY(r.fechaSubida)} {r.horaSubida} · {r.subidoPor||"—"}</td>
                <td style={{whiteSpace:"nowrap"}}><button className="btn btn-secondary btn-sm" onClick={()=>ver(r)}>👁️ Ver</button> <button className="btn btn-danger btn-sm" onClick={()=>eliminar(r)}><Icon name="trash" size={12}/></button></td>
              </tr>))}</tbody>
          </table></div>
          <div style={{fontSize:11,color:"var(--muted)",marginTop:8,lineHeight:1.6}}>
            Fechas de abono registradas: {fechasReg.length} día(s), del {fechaDMY(fechasReg[0])} al {fechaDMY(fechasReg[fechasReg.length-1])}.
            {faltan.length>0&&<div style={{color:"var(--amber)"}}>ℹ️ Sin reporte entre esas fechas: {faltan.slice(0,15).map(fechaDMY).join(", ")}{faltan.length>15?"…":""} (si fueron días sin abonos, es normal).</div>}
          </div></>}
      </div>
      {rep&&!res&&<div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Cruzando con las ventas de Atento…</div>}
      {res&&<>
        <div className="cards">
          <div className="card"><div className="card-label">Operaciones Niubiz</div><div className="card-value">{T.n}</div><div className="card-sub">{fmt(T.imp)} · {fMin===fMax?fMin:fMin+" al "+fMax}</div></div>
          <div className="card"><div className="card-label">Costo real de cobrar con POS</div><div className="card-value red">{fmt(T.com+T.igv)}</div><div className="card-sub">comisión {fmt(T.com)} + IGV {fmt(T.igv)} · {T.imp>0?((T.com+T.igv)/T.imp*100).toFixed(1):0}% de lo vendido</div></div>
          <div className="card"><div className="card-label">Según tu contrato</div><div className="card-value amber">{fmt(T.pact)}</div><div className="card-sub">{Math.abs(T.com-T.pact)<0.05?"✅ La comisión cobrada coincide":"Diferencia de "+fmt(T.com-T.pact)}</div></div>
          <div className="card"><div className="card-label">Discrepancias</div><div className={"card-value "+(difs.length+res.soloAtento.length?"red":"green")}>{difs.length+res.soloAtento.length}</div><div className="card-sub">{res.filas.filter(f=>f.estado==="soloNiubiz"||f.estado==="sinMaquina").length} solo Niubiz · {res.soloAtento.length} solo Atento · {res.filas.filter(f=>f.comDistinta).length} comisión · {res.filas.filter(f=>f.igvAlto).length} IGV · {res.filas.filter(f=>f.depDistinto).length} depósito</div></div>
        </div>
        {res.filas.some(f=>f.estado==="sinAtento")&&<div style={{padding:"9px 12px",background:"rgba(245,158,11,.1)",border:"1px solid rgba(245,158,11,.3)",borderRadius:8,fontSize:12,color:"var(--amber)",marginBottom:12}}>
          📡 {res.filas.filter(f=>f.estado==="sinAtento").length} operación(es) son de máquinas y días <strong>sin reporte de Atento subido</strong>: no se pueden comparar hasta subirlo (no cuentan como discrepancia).
        </div>}
        {T.n>0&&(()=>{const c=T.com+T.igv,p=c/T.imp,tk=T.imp/T.n,co=c/T.n,sube=p/(1-p)*100;return(
        <div className="section">
          <div className="section-header"><h3>Qué nos cobra Niubiz (para decidir precios)</h3></div>
          <div className="cards">
            <div className="card"><div className="card-label">Costo real %</div><div className="card-value red">{(p*100).toFixed(2)}%</div><div className="card-sub">de cada venta con tarjeta (comisión + S/ fijo + IGV)</div></div>
            <div className="card"><div className="card-label">Ticket promedio</div><div className="card-value">{fmt(tk)}</div><div className="card-sub">{T.n} operaciones</div></div>
            <div className="card"><div className="card-label">Costo por operación</div><div className="card-value amber">{fmt(co)}</div><div className="card-sub">promedio con IGV</div></div>
            <div className="card"><div className="card-label">Subida de precio para cubrirlo</div><div className="card-value">{sube.toFixed(1)}%</div><div className="card-sub">solo en lo que se paga con tarjeta; el efectivo/Yape no pagan esta comisión</div></div>
          </div>
        </div>);})()}
        <div className="section">
          <div className="section-header"><h3>Resumen por máquina</h3></div>
          <div className="table-wrap"><table>
            <thead><tr><th>Máquina</th><th>Operaciones</th><th>Importe</th><th>Comisión</th><th>IGV</th><th>Costo real</th><th>% real</th><th>Dif. contrato</th><th>Coinciden</th><th>Solo Niubiz</th><th>Sin Atento</th></tr></thead>
            <tbody>
              {filasMaq.map(r=><tr key={r.comercio} style={{cursor:"pointer"}} onClick={()=>setMaqF(maqF===r.comercio?"todas":r.comercio)}>
                <td><strong title={ubicDe(maqPorComercio[r.comercio])} style={{cursor:"help",textDecoration:"underline dotted",textUnderlineOffset:3}}>{r.maquina}</strong></td><td>{r.n}</td><td>{fmt(r.imp)}</td><td>{fmt(r.com)}</td>
                <td>{fmt(r.igv)}</td><td>{fmt(r.com+r.igv)}</td><td>{r.imp>0?((r.com+r.igv)/r.imp*100).toFixed(1):0}%</td><td style={{color:Math.abs(r.com-r.pact)>0.05?"var(--red)":"var(--green)"}}>{Math.abs(r.com-r.pact)>0.05?fmt(r.com-r.pact):"✓"}</td>
                <td>{r.ok}</td><td style={{color:r.solo?"var(--red)":"inherit"}}>{r.solo}</td><td style={{color:r.sinAt?"var(--amber)":"inherit"}}>{r.sinAt}</td>
              </tr>)}
            </tbody>
          </table></div>
        </div>
        <div className="section">
          <div className="section-header"><h3>Comparativo por operación</h3>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              <button className={"btn btn-sm "+(filtro==="dif"?"btn-primary":"btn-secondary")} onClick={()=>setFiltro("dif")}>Solo discrepancias ({difs.length+res.soloAtento.length})</button>
              <button className={"btn btn-sm "+(filtro==="todas"?"btn-primary":"btn-secondary")} onClick={()=>setFiltro("todas")}>Todas ({res.filas.length})</button>
              {maqF!=="todas"&&<button className="btn btn-sm btn-secondary" onClick={()=>setMaqF("todas")}>✕ {nombreMaq(maqF)}</button>}
              <button className="btn btn-sm btn-secondary" onClick={exportar}>⬇️ Excel (CSV)</button>
            </div>
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th>Ítem</th><th>Fecha y hora</th><th>Máquina</th><th>Tarjeta</th><th>Importe</th><th>Comisión</th><th>IGV</th><th>Contrato</th><th>Dif.</th><th>Estado</th></tr></thead>
            <tbody>
              {lista.length===0&&<tr><td colSpan={10} style={{padding:24,textAlign:"center",color:"var(--muted)"}}>{filtro==="dif"?"🎉 Sin discrepancias en las operaciones comparables.":"Sin operaciones"}</td></tr>}
              {lista.map(f=><tr key={f.item}>
                <td>{f.item}</td><td>{f.fecha} {f.hora}</td><td><strong title={ubicDe(f.mid)} style={{cursor:"help",textDecoration:"underline dotted",textUnderlineOffset:3}}>{f.maquina}</strong></td>
                <td style={{fontSize:11,color:"var(--muted)"}}>{f.tipoTarjeta} {f.tarjeta.slice(-4)}</td>
                <td>{fmt(f.importe)}</td><td>{fmt(f.comision)}</td><td>{fmt(f.igv)}</td><td>{fmt(f.pactada)}</td>
                <td style={{color:f.comDistinta?"var(--red)":"var(--muted)"}}>{f.comDistinta?(f.difCom>0?"+":"")+f.difCom.toFixed(2):"—"}</td>
                <td>{bdg(f)}{f.comDistinta&&<span className="badge red" style={{marginLeft:4}}>Comisión distinta</span>}{f.igvAlto&&<span className="badge red" style={{marginLeft:4}}>IGV alto</span>}{f.depDistinto&&<span className="badge red" style={{marginLeft:4}}>Depósito no cuadra</span>}</td>
              </tr>)}
              {filtro==="dif"&&maqF==="todas"&&res.soloAtento.map((a,i)=><tr key={"a"+i}>
                <td>—</td><td>{a.fecha} {a.hora}</td><td><strong title={ubicDe(a.mid)} style={{cursor:"help",textDecoration:"underline dotted",textUnderlineOffset:3}}>{a.maquina}</strong></td><td style={{fontSize:11,color:"var(--muted)"}}>{a.pago}</td>
                <td>{fmt(a.valor)}</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td>
                <td><span className="badge red">Solo en Atento</span></td>
              </tr>)}
            </tbody>
          </table></div>
          <div style={{fontSize:11,color:"var(--muted)",marginTop:8}}>«Solo en Atento» = ventas con tarjeta/QR que Atento registró y que no aparecen en este reporte; pueden estar en otro abono (el reporte es por fecha de abono) o no haberse cobrado.</div>
        </div>
        <div className="section">
          <div className="section-header"><h3>Otros movimientos de Niubiz</h3></div>
          {rep.cargos.length===0?<div style={{padding:16,color:"var(--muted)",fontSize:13}}>Sin otros movimientos.</div>:
          <div className="table-wrap"><table>
            <thead><tr><th>Fecha</th><th>Máquina</th><th>Movimiento</th><th>Importe</th><th>Depositado / descontado</th></tr></thead>
            <tbody>{rep.cargos.sort((a,b)=>nombreMaq(a.comercio).localeCompare(nombreMaq(b.comercio),"es",{numeric:true})).map((c,i)=><tr key={i}><td>{c.fecha}</td><td><strong title={ubicDe(maqPorComercio[c.comercio])} style={{cursor:"help",textDecoration:"underline dotted",textUnderlineOffset:3}}>{nombreMaq(c.comercio)}</strong></td><td>{c.tipo}</td><td>{fmt(c.importe)}{/mensualidad/i.test(c.tipo)&&(Math.abs(Math.abs(c.importe)-tarifa0.mensual)>0.011||Math.abs(Math.abs(c.igv)-tarifa0.mensual*tarifa0.igv/100)>0.011)&&<span className="badge red" style={{marginLeft:6}}>≠ contrato ({fmt(tarifa0.mensual)} + IGV)</span>}</td><td style={{color:c.depositado<0?"var(--red)":"var(--green)"}}>{fmt(c.depositado)}</td></tr>)}</tbody>
          </table></div>}
          <div style={{fontSize:12,color:"var(--muted)",marginTop:8,lineHeight:1.6}}>
            Alquiler de POS: {mensual.length} cobro(s) por {fmt(-mensual.reduce((s,c)=>s+c.depositado,0))} (IGV incluido; contrato: S/ {tarifa0.mensual.toFixed(2)} + IGV por terminal). Traslados de deuda: neto {fmt(traslados.reduce((s,c)=>s+c.depositado,0))}. Total de otros movimientos: {fmt(cargosTot)}.
            {(()=>{const cnt={};mensual.forEach(c=>{cnt[c.comercio]=(cnt[c.comercio]||0)+1;});const rep2=Object.entries(cnt).filter(([,n])=>n>1);const sinM=Object.keys(porMaq).filter(c=>!cnt[c]);return <>{rep2.length>0&&<div style={{color:"var(--red)"}}>⚠️ Mensualidad cobrada más de una vez: {rep2.map(([c])=>nombreMaq(c)).join(", ")}.</div>}{sinM.length>0&&<div>ℹ️ Sin mensualidad en este reporte: {sinM.map(c=>nombreMaq(c)).join(", ")}.</div>}</>;})()}
          </div>
        </div>
      </>}
    </div>
  );
}

// ─── Mensajes de confirmación (siempre visibles, aunque la pantalla se recargue) ──────────
let _toastFn=null;
function notificar(texto,tipo="ok"){if(_toastFn)_toastFn({texto,tipo,id:Date.now()+Math.random()});}
function ToastHost(){
  const [lista,setLista]=useState([]);
  useEffect(()=>{
    _toastFn=(t)=>{setLista(l=>[...l.slice(-2),t]);setTimeout(()=>setLista(l=>l.filter(x=>x.id!==t.id)),9000);};
    return()=>{_toastFn=null;};
  },[]);
  if(!lista.length)return null;
  return(
    <div style={{position:"fixed",top:16,right:16,zIndex:9999,display:"flex",flexDirection:"column",gap:8,maxWidth:"min(420px,calc(100vw - 32px))"}}>
      {lista.map(t=>(
        <div key={t.id} style={{background:t.tipo==="error"?"#fef2f2":"#ecfdf5",border:"1px solid "+(t.tipo==="error"?"#fca5a5":"#6ee7b7"),color:"#111827",borderRadius:12,padding:"12px 14px",boxShadow:"0 8px 24px rgba(0,0,0,.18)",display:"flex",gap:10,alignItems:"flex-start",fontSize:13}}>
          <span style={{fontSize:18,lineHeight:1}}>{t.tipo==="error"?"⚠️":"✅"}</span>
          <div style={{flex:1,whiteSpace:"pre-line"}}>{t.texto}</div>
          <button onClick={()=>setLista(l=>l.filter(x=>x.id!==t.id))} style={{border:"none",background:"transparent",cursor:"pointer",fontSize:16,color:"#6b7280",lineHeight:1}}>×</button>
        </div>
      ))}
    </div>
  );
}

// ─── LOTES: helpers compartidos ───────────────────────────────────────────────
const lotesDe=(data,productoId,soloConStock=true)=>(data.lotes||[])
  .filter(l=>l.productoId===productoId&&(!soloConStock||(l.cantidadActual||0)>0))
  .sort((a,b)=>(a.fechaVencimiento||"9999-12-31").localeCompare(b.fechaVencimiento||"9999-12-31")||(a.fechaIngreso||"").localeCompare(b.fechaIngreso||""));
const etiquetaLote=(l)=>`${l.proveedorNombre||"Sin asignar"} · vence ${l.fechaVencimiento||"s/f"} · quedan ${l.cantidadActual} · S/ ${(+l.costoUnitario||0).toFixed(2)}`;
const costoPromedioLotes=(data,productoId)=>{
  const ls=lotesDe(data,productoId);const u=ls.reduce((t,l)=>t+l.cantidadActual,0);
  return u>0?ls.reduce((t,l)=>t+l.cantidadActual*(+l.costoUnitario||0),0)/u:null;
};
const crearLoteRPC=async({productoId,proveedorId,proveedorNombre,cantidad,costo,fechaIngreso,fechaVenc,factura,nota,usuario})=>{
  const idLote=uid();
  const {error}=await supabase.rpc("crear_lote",{p_id:idLote,p_producto_id:productoId,p_proveedor_id:proveedorId||null,p_proveedor_nombre:proveedorNombre||"",
    p_cantidad:+cantidad,p_costo:+costo||0,p_fecha_ingreso:fechaIngreso||ahoraLocal().fecha,p_fecha_venc:fechaVenc||null,p_factura:factura||null,p_nota:nota||null,p_usuario:usuario||""});
  if(error)throw error;
  return idLote;
};
const moverLoteRPC=async({loteId,tipo,cantidad,fecha,maquinaId,motivo,usuario,nota})=>{
  const {error}=await supabase.rpc("mover_lote",{p_lote_id:loteId,p_tipo:tipo,p_cantidad:+cantidad,p_fecha:fecha||ahoraLocal().fecha,p_maquina_id:maquinaId||null,p_motivo:motivo||null,p_usuario:usuario||"",p_nota:nota||null});
  if(error)throw error;
};

// ─── PRODUCTOS ────────────────────────────────────────────────────────────────
function Productos({data,save,del,soloEditar=false,recargar=null,usuarioNombre="",esAdmin=false}){
  const [busqueda,setBusqueda]=useState("");
  const [filtro,setFiltro]=useState("todos"); // todos | bajo | vence | sinstock
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [precioEdit,setPrecioEdit]=useState("");
  const [editandoPrecioId,setEditandoPrecioId]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [vaciar,setVaciar]=useState(null); // {paso:1|2,texto,haciendo}
  const [nuevoLote,setNuevoLote]=useState(null); // {proveedorId,factura,q,filas:{[productoId]:{cantidad,costo,fechaVenc}}}
  const [guardandoLote,setGuardandoLote]=useState(false);
  const [entrada,setEntrada]=useState(null); // {producto, cantidad, fechaVenc, costo, proveedorId, factura}
  const FORM0={nombre:"",costoTienda:"",costo:"",margen:"",precioVenta:"",proveedor:"",fecha:"",cantidad:"",minimo:"",fechaReg:"",fechaVenc:""};
  const [form,setForm]=useState(FORM0);

  const est=(c,m)=>c&&m?(+c*(1+ +m/100)).toFixed(2):"";
  const mReal=(c,pr)=>(+c>0&&+pr>0)?Math.round(((+pr/+c)-1)*1000)/10:null;
  const [verPos,setVerPos]=useState(false);
  const [metaPos,setMetaPos]=useState(40);
  const tPos=tarifaPOS(null);
  const posUnidad=(pr)=>((+pr||0)*tPos.tasa/100+tPos.fijo)*(1+tPos.igv/100);
  const margenConPos=(c,pr)=>(+c>0&&+pr>0)?Math.round(((+pr-posUnidad(pr))/+c-1)*1000)/10:null;
  const precioMetaPos=(c)=>{const k=1-tPos.tasa/100*(1+tPos.igv/100);if(!(+c>0)||k<=0.05)return null;return Math.ceil(((+c*(1+(+metaPos||0)/100))+tPos.fijo*(1+tPos.igv/100))/k*10-1e-9)/10;};
  const colorMg=(v)=>v<0?{background:"rgba(239,68,68,.15)",color:"var(--red)"}:v<40?{background:"rgba(249,115,22,.18)",color:"#f97316"}:v<60?{background:"rgba(16,185,129,.15)",color:"var(--green)"}:{background:"rgba(59,130,246,.18)",color:"#2563eb"};
  const stockDe=(id)=>(data.stock||[]).find(s=>s.productoId===id)||null;
  const diasPara=(f)=>Math.ceil((new Date(f)-new Date())/(1000*60*60*24));

  const abrirNuevo=()=>{setForm({...FORM0,fecha:ahoraLocal().fecha});setEditando(null);setModal(true);};
  const abrirEditar=(p)=>{
    const s=stockDe(p.id);
    setForm({
      nombre:p.nombre||"",costoTienda:p.costoTienda!=null?String(p.costoTienda):"",costo:String(p.costo??""),margen:String(p.margen??""),
      precioVenta:String(p.precioVenta||""),
      proveedor:p.proveedor||"",fecha:p.fecha||ahoraLocal().fecha,
      cantidad:s?String(s.cantidad):"",minimo:s?String(s.minimo):"",
      fechaReg:s?.fechaReg||"",fechaVenc:s?.fechaVenc||"",
    });
    setEditando(p);setModal(true);
  };

  // @@doSave
  const doSave=async()=>{
    if(!form.nombre||!form.costo)return;
    const e=parseFloat(est(form.costo,form.margen));
    const obj={
      nombre:form.nombre.trim(),costo:+form.costo,margen:(mReal(form.costo,form.precioVenta)!=null?mReal(form.costo,form.precioVenta):(+form.margen||0)),
      precioVenta:form.precioVenta?+form.precioVenta:(isNaN(e)?+form.costo:e),
      proveedor:form.proveedor,fecha:form.fecha,
      costoTienda:form.costoTienda!==""&&form.costoTienda!=null?+form.costoTienda:null,
    };
    setModal(false);
    const pid=editando?editando.id:uid();
    await save("productos",pid,editando?{...editando,...obj}:{id:pid,...obj});
    // Stock por lotes: el stock inicial entra como un lote; si ya tiene lotes, la cantidad solo cambia con ingresos/salidas
    try{
      const s=editando?stockDe(editando.id):null;
      const tieneLotes=lotesDe(data,pid,false).length>0;
      const actual=s?(+s.cantidad||0):0;
      const nuevo=(form.cantidad===""||!esAdmin)?actual:+form.cantidad;
      const dif=nuevo-actual;
      if(!tieneLotes&&dif>0){
        const prov=(data.proveedores||[]).find(x=>(x.nombre||"").trim().toLowerCase()===(form.proveedor||"").trim().toLowerCase());
        await crearLoteRPC({productoId:pid,proveedorId:prov?.id,proveedorNombre:form.proveedor,cantidad:dif,costo:+form.costo,fechaIngreso:form.fechaReg||ahoraLocal().fecha,fechaVenc:form.fechaVenc,nota:"Ingreso inicial",usuario:usuarioNombre});
        if(form.minimo!=="")await supabase.from("stock").update({minimo:+form.minimo}).eq("producto_id",pid);
      }else if(tieneLotes){
        // Cambio de fecha de vencimiento: se corrige en el/los lote(s) que tienen esa fecha (la más próxima)
        const vencOrig=s?.fechaVenc||"";
        if(form.fechaVenc&&form.fechaVenc!==vencOrig){
          const conStock=lotesDe(data,pid);
          let objetivo=conStock.filter(l=>(l.fechaVencimiento||"")===vencOrig);
          if(!objetivo.length)objetivo=conStock;
          for(const l of objetivo){
            const {error}=await supabase.from("lotes").update({fecha_vencimiento:form.fechaVenc}).eq("id",l.id);
            if(error)throw error;
          }
          const resto=conStock.filter(l=>!objetivo.includes(l)).map(l=>l.fechaVencimiento).filter(Boolean);
          const minV=[form.fechaVenc,...resto].sort()[0];
          await supabase.from("stock").update({fecha_venc:minV,fecha_vencimiento:minV}).eq("producto_id",pid);
        }
        if(dif>0){
          // Corrección hacia arriba: entra como un lote de ajuste
          const prov=(data.proveedores||[]).find(x=>(x.nombre||"").trim().toLowerCase()===(form.proveedor||"").trim().toLowerCase());
          await crearLoteRPC({productoId:pid,proveedorId:prov?.id,proveedorNombre:form.proveedor,cantidad:dif,costo:+form.costo,fechaIngreso:ahoraLocal().fecha,fechaVenc:form.fechaVenc,nota:"Ajuste de inventario (edición del producto)",usuario:usuarioNombre});
        }else if(dif<0){
          // Corrección hacia abajo: se descuenta de los lotes que vencen primero
          let falta=-dif;
          for(const l of lotesDe(data,pid)){
            if(falta<=0)break;
            const q=Math.min(falta,l.cantidadActual);
            await moverLoteRPC({loteId:l.id,tipo:"ajuste",cantidad:q,motivo:"Corrección de stock (edición del producto)",usuario:usuarioNombre,nota:"Ajuste de inventario"});
            falta-=q;
          }
        }
        if(form.minimo!==""){await supabase.from("stock").update({minimo:+form.minimo}).eq("producto_id",pid);}
      }else if(s||form.minimo!==""||form.fechaVenc!==""){
        const sid=s?s.id:uid();
        await save("stock",sid,{...(s||{}),id:sid,productoId:pid,cantidad:Math.max(0,nuevo),minimo:form.minimo===""?(s?s.minimo:10):+form.minimo,fechaVenc:form.fechaVenc||null,fechaReg:form.fechaReg||(s?s.fechaReg:null)||ahoraLocal().fecha});
      }
      if(recargar)await recargar();
    }catch(err){alert("No se pudo guardar el stock: "+(err.message||""));}
    setEditando(null);
  };
  // @@fin-doSave

  // @@entrada
  const eliminarProducto=async(p)=>{
    try{
      const cnt=async(tabla)=>{const {count,error}=await supabase.from(tabla).select("id",{count:"exact",head:true}).eq("producto_id",p.id);if(error)throw error;return count||0;};
      const [nVen,nTras,nEco]=[await cnt("ventas"),await cnt("traslados"),await cnt("productos_eco")];
      if(nTras>0||nEco>0){alert('No se puede eliminar "'+p.nombre+'": está en '+(nTras>0?nTras+" traslado(s)":"")+(nTras>0&&nEco>0?" y ":"")+(nEco>0?nEco+" lista(s) económica(s)":"")+". Quítalo de ahí primero.");return;}
      if(nVen>0&&!window.confirm('"'+p.nombre+'" tiene '+nVen+' venta(s) registradas. Si lo eliminas, esas ventas se conservan pero quedan sin producto asociado (su costo se estimará). ¿Eliminar de todas formas?'))return;
      if(nVen>0){
        await supabase.from("ventas").update({producto_nombre:p.nombre}).eq("producto_id",p.id).is("producto_nombre",null);
        const {error:e1}=await supabase.from("ventas").update({producto_id:null}).eq("producto_id",p.id);if(e1)throw e1;
      }
      const {error:e2}=await supabase.from("lotes").delete().eq("producto_id",p.id);if(e2)throw e2;
      const {error:e3}=await supabase.from("productos").delete().eq("id",p.id);if(e3)throw e3;
      notificar('Producto "'+p.nombre+'" eliminado');
      if(recargar)await recargar();
    }catch(err){alert("No se pudo eliminar el producto: "+(err.message||err));}
  };
  const resumenVaciar=()=>{const ids=new Set((data.productos||[]).map(p=>p.id));let uds=0,lts=0,val=0;
    ids.forEach(pid=>lotesDe(data,pid).forEach(l=>{if(l.cantidadActual>0){lts++;uds+=l.cantidadActual;val+=l.cantidadActual*(+l.costoUnitario||0);}}));
    const sinLote=(data.stock||[]).filter(x=>ids.has(x.productoId)&&(+x.cantidad||0)>0&&lotesDe(data,x.productoId).length===0).reduce((t,x)=>t+(+x.cantidad||0),0);
    return{uds:uds+sinLote,lts,val,prods:ids.size};};
  const vaciarStock=async()=>{
    if(!vaciar||vaciar.haciendo)return;setVaciar({...vaciar,haciendo:true});
    try{
      const ids=(data.productos||[]).map(p=>p.id);let n=0;
      for(const pid of ids){for(const l of lotesDe(data,pid)){if(l.cantidadActual>0){await moverLoteRPC({loteId:l.id,tipo:"ajuste",cantidad:l.cantidadActual,motivo:"Vaciado total del stock",usuario:usuarioNombre,nota:"Stock vaciado por el administrador"});n++;}}}
      if(ids.length){const {error}=await supabase.from("stock").update({cantidad:0}).in("producto_id",ids);if(error)throw error;}
      notificar("Stock vaciado ("+n+" lote(s) puestos en 0)");setVaciar(null);
      if(recargar)await recargar();
    }catch(err){alert("No se pudo vaciar el stock: "+(err.message||err));setVaciar(null);if(recargar)await recargar();}
  };
  const guardarNuevoLote=async()=>{
    const nl=nuevoLote;if(!nl||guardandoLote)return;
    const prov=(data.proveedores||[]).find(x=>x.id===nl.proveedorId);
    const lineas=Object.entries(nl.filas).filter(([,f])=>+f.cantidad>0);
    if(!prov){alert("Elige el proveedor del recibo.");return;}
    if(lineas.length===0){alert("Pon la cantidad de al menos un producto.");return;}
    if(!String(nl.factura||"").trim()){alert("Escribe el número del comprobante (ej.: F001-1234).");return;}
    if(!nl.fecha){alert("Pon la fecha del comprobante.");return;}
    {const sumaC=lineas.reduce((t,[pid,f])=>{const pp=(data.productos||[]).find(x=>x.id===pid);const c=+f.costo>0?+f.costo:(+pp?.costo||0);return t+(+f.cantidad)*c;},0);
     if(nl.total!==""&&Math.abs(sumaC-(+nl.total))>0.05&&!window.confirm("La suma de los productos es S/ "+sumaC.toFixed(2)+" pero el total del comprobante es S/ "+(+nl.total).toFixed(2)+" (diferencia S/ "+(sumaC-(+nl.total)).toFixed(2)+").\n\n¿Guardar de todos modos?"))return;}
    setGuardandoLote(true);
    try{
      const ahora=ahoraLocal();const ingId=uid();
      const fechaComp=nl.fecha||ahora.fecha;
      await save("ingresosLote",ingId,{id:ingId,fecha:fechaComp,hora:ahora.hora.slice(0,5),proveedorId:prov.id,proveedorNombre:prov.nombre,factura:nl.factura||null,tipoComprobante:nl.tipo||null,totalComprobante:nl.total===""?null:+nl.total,usuarioNombre:usuarioNombre||""});
      const idsLotes=[];
      for(const [pid,f] of lineas){
        const p=(data.productos||[]).find(x=>x.id===pid);if(!p)continue;
        const n=+f.cantidad;const costo=+f.costo>0?+f.costo:(+p.costo||0);
        const idL=await crearLoteRPC({productoId:pid,proveedorId:prov.id,proveedorNombre:prov.nombre,cantidad:n,costo,fechaIngreso:fechaComp,fechaVenc:f.fechaVenc,factura:nl.factura,nota:"Nuevo lote",usuario:usuarioNombre});
        idsLotes.push(idL);
        if(+f.precio>0){const {error:ep}=await supabase.from("lotes").update({precio_sugerido:+f.precio}).eq("id",idL);if(ep)throw ep;}
        // El costo del producto pasa a ser el promedio ponderado de los lotes con stock
        const ls=[...lotesDe(data,pid),{cantidadActual:n,costoUnitario:costo}];
        const u=ls.reduce((t,l)=>t+l.cantidadActual,0);
        const prom=u>0?ls.reduce((t,l)=>t+l.cantidadActual*(+l.costoUnitario||0),0)/u:p.costo;
        if(prom>0&&Math.abs(prom-(p.costo||0))>0.004)await save("productos",pid,{...p,costo:+prom.toFixed(2)});
      }
      if(idsLotes.length){const {error}=await supabase.from("lotes").update({ingreso_id:ingId}).in("id",idsLotes);if(error)throw error;}
      notificar("Lote guardado: "+idsLotes.length+" producto(s) de "+prov.nombre);
      setNuevoLote(null);
      if(recargar)await recargar();
    }catch(err){alert("No se pudo guardar el lote: "+(err.message||""));}
    setGuardandoLote(false);
  };
  const guardarEntrada=async()=>{
    const n=+(entrada&&entrada.cantidad);
    if(!n||n<=0)return;
    const p=entrada.producto;
    const e=entrada;
    const prov=(data.proveedores||[]).find(x=>x.id===e.proveedorId);
    setEntrada(null);
    try{
      await crearLoteRPC({productoId:p.id,proveedorId:prov?.id,proveedorNombre:prov?.nombre||p.proveedor||"",cantidad:n,costo:+e.costo||p.costo,fechaIngreso:ahoraLocal().fecha,fechaVenc:e.fechaVenc,factura:e.factura,usuario:usuarioNombre});
      // El costo del producto pasa a ser el promedio ponderado de los lotes con stock
      const ls=[...lotesDe(data,p.id),{cantidadActual:n,costoUnitario:+e.costo||p.costo}];
      const u=ls.reduce((t,l)=>t+l.cantidadActual,0);
      const prom=u>0?ls.reduce((t,l)=>t+l.cantidadActual*(+l.costoUnitario||0),0)/u:p.costo;
      if(prom>0&&Math.abs(prom-(p.costo||0))>0.004)await save("productos",p.id,{...p,costo:+prom.toFixed(2)});
      notificar("Lote registrado: "+n+" unidades de "+p.nombre);
      if(recargar)await recargar();
    }catch(err){alert("No se pudo registrar el ingreso: "+(err.message||""));}
  };
  // @@fin-entrada

  const guardarPrecio=async(p)=>{const mr=(+p.costo>0&&+precioEdit>0)?Math.round(((+precioEdit/+p.costo)-1)*1000)/10:p.margen;await save("productos",p.id,{...p,precioVenta:+precioEdit,margen:mr});setEditandoPrecioId(null);};

  const filas=[...data.productos].sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||"")).map(p=>({p,s:stockDe(p.id)}));
  const q=busqueda.toLowerCase();
  const filtradas=filas.filter(({p,s})=>{
    if(q&&!(p.nombre||"").toLowerCase().includes(q)&&!(p.proveedor||"").toLowerCase().includes(q))return false;
    if(filtro==="bajo")return !!s&&s.cantidad<=s.minimo;
    if(filtro==="vence")return !!s&&!!s.fechaVenc&&diasPara(s.fechaVenc)<=30;
    if(filtro==="sinstock")return !s;
    return true;
  });
  const nBajo=filas.filter(({s})=>s&&s.cantidad<=s.minimo).length;
  const nVence=filas.filter(({s})=>s&&s.fechaVenc&&diasPara(s.fechaVenc)<=30).length;
  const nSin=filas.filter(({s})=>!s).length;
  const valorStock=filas.reduce((t,{p,s})=>t+(s?(+s.cantidad||0)*(+p.costo||0):0),0);

  return(
    <div>
      <SearchBar value={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o proveedor..." total={data.productos.length} filtrado={filtradas.length}/>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:12}}>
        {[["todos","Todos ("+filas.length+")"],["bajo","⚠️ Stock bajo ("+nBajo+")"],["vence","⏳ Por vencer ("+nVence+")"],["sinstock","📭 Sin stock registrado ("+nSin+")"]].map(([id,l])=>(
          <button key={id} onClick={()=>setFiltro(id)} style={{padding:"6px 14px",borderRadius:20,fontSize:12,fontWeight:700,cursor:"pointer",border:"2px solid "+(filtro===id?"var(--accent)":"var(--border)"),background:filtro===id?"var(--accent)":"#fff",color:filtro===id?"#000":"var(--muted)"}}>{l}</button>
        ))}
      </div>
      <div className="section">
        <div className="section-header">
          <h3>Productos y stock del almacén</h3>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:11,color:"var(--muted)"}}>Inventario al costo: <strong style={{color:"var(--text)"}}>{fmt(valorStock)}</strong></span>
            <button className={"btn btn-sm "+(verPos?"btn-primary":"btn-secondary")} onClick={()=>setVerPos(!verPos)} title="Muestra cuánto ganas si te pagan con tarjeta o QR (descuenta la comisión del POS)">💳 Con POS</button>
            {verPos&&<label style={{fontSize:11,color:"var(--muted)"}}>Meta <input type="number" value={metaPos} onChange={e=>setMetaPos(e.target.value)} style={{width:52,padding:"3px 6px"}}/>%</label>}
            <button className="btn btn-primary" style={{fontWeight:800}} title="Registrar la mercadería de un comprobante (factura, boleta o guía)" onClick={()=>setNuevoLote({proveedorId:"",tipo:"Factura",factura:"",fecha:ahoraLocal().fecha,total:"",q:"",filas:{}})}>📦 Ingresar lote</button>
            <button className="btn btn-secondary btn-sm" onClick={abrirNuevo} style={{fontWeight:700}}>➕ Nuevo producto</button>
            {esAdmin&&<button className="btn btn-danger btn-sm" title="Pone en 0 todo el stock del almacén (queda registrado como ajuste)" onClick={()=>{const r=resumenVaciar();if(r.uds<=0){alert("No hay stock para vaciar.");return;}if(window.confirm("⚠️ VACIAR STOCK\n\nVas a poner en 0 "+r.uds+" unidad(es) de "+r.lts+" lote(s) (valor al costo S/ "+r.val.toFixed(2)+").\n\n¿Quieres continuar?"))setVaciar({paso:2,texto:""});}}>🗑️ Vaciar stock</button>}
          </div>
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>Producto</th><th>Proveedor</th><th>Costo</th><th>Margen</th><th>Precio venta</th>{verPos&&<th>Ganancia con POS</th>}{verPos&&<th>Precio para meta {metaPos}%</th>}<th>Stock</th><th>Mínimo</th><th>Estado</th><th>F.Vencimiento</th><th>Acciones</th></tr></thead>
          <tbody>
            {filtradas.length===0&&<tr><td colSpan={verPos?12:10} style={{padding:24,textAlign:"center",color:"var(--muted)"}}>Sin productos con este filtro</td></tr>}
            {filtradas.map(({p,s})=>{
              const e=((+p.costo||0)*(1+(+p.margen||0)/100)).toFixed(2);
              const epId=editandoPrecioId===p.id;
              const bajo=!!s&&s.cantidad<=s.minimo;
              const dias=s&&s.fechaVenc?diasPara(s.fechaVenc):null;
              return(<tr key={p.id}>
                <td><strong>{p.nombre}</strong></td>
                <td style={{color:"var(--muted)"}}>{p.proveedor||"—"}</td>
                <td>{fmt(p.costo)}</td>
                <td>{(()=>{const mr=mReal(p.costo,p.precioVenta);const v=mr!=null?mr:+p.margen||0;return <span className={"badge "+(v<0?"red":v<40?"":v<60?"green":"blue")} style={v>=0&&v<40?{background:"rgba(249,115,22,.18)",color:"#f97316"}:v>=60?{background:"rgba(59,130,246,.18)",color:"#2563eb"}:undefined}>{v}%</span>;})()}</td>
                <td>{epId
                  ?<div style={{display:"flex",gap:5,alignItems:"center"}}>
                      <input type="number" step="0.10" value={precioEdit} onChange={ev=>setPrecioEdit(ev.target.value)} style={{width:75,padding:"4px 7px",background:"var(--surface2)",border:"1px solid var(--accent)",borderRadius:7,color:"var(--text)",fontSize:12}}/>
                      <button className="btn btn-primary btn-sm" onClick={()=>guardarPrecio(p)}>OK</button>
                      <button className="btn btn-secondary btn-sm" onClick={()=>setEditandoPrecioId(null)}>✕</button>
                    </div>
                  :<div style={{display:"flex",alignItems:"center",gap:6}}>
                      <span className="precio-real">{fmt(p.precioVenta||e)}</span>
                      <button className="btn btn-secondary btn-sm" onClick={()=>{setEditandoPrecioId(p.id);setPrecioEdit(p.precioVenta||e);}}><Icon name="edit" size={11}/></button>
                    </div>
                }</td>
                {verPos&&<td>{(()=>{const pr=p.precioVenta||+e;const m=margenConPos(p.costo,pr);if(m==null)return "—";return <span><span className="badge" style={colorMg(m)}>{m}%</span> <span style={{fontSize:11,color:"var(--muted)"}}>(S/ {(pr-posUnidad(pr)-(+p.costo||0)).toFixed(2)} por unidad)</span></span>;})()}</td>}
                {verPos&&<td>{(()=>{const pm=precioMetaPos(p.costo);if(pm==null)return "—";const pr=+p.precioVenta||+e;return pr>=pm?<span style={{color:"var(--green)"}}>✓ OK</span>:<span><strong>{fmt(pm)}</strong> <span style={{fontSize:11,color:"var(--muted)"}}>(+{fmt(pm-pr)})</span></span>;})()}</td>}
                <td>{s?<span style={{fontSize:15,fontWeight:800,color:bajo?"var(--red)":"var(--text)"}}>{s.cantidad}</span>:<span style={{color:"var(--muted)",fontSize:11}}>—</span>}</td>
                <td style={{color:"var(--muted)"}}>{s?s.minimo:"—"}</td>
                <td>{!s
                  ?<span className="badge" style={{background:"rgba(100,116,139,.15)",color:"var(--muted)"}}>Sin stock</span>
                  :<span className={"badge "+(bajo?"red":s.cantidad>s.minimo*2?"green":"amber")}>{bajo?"Stock bajo":s.cantidad>s.minimo*2?"OK":"Moderado"}</span>}</td>
                <td>{dias===null
                  ?<span style={{color:"var(--muted)",fontSize:11}}>—</span>
                  :<span style={{fontSize:11,fontWeight:600,color:dias<=7?"var(--red)":dias<=30?"var(--accent)":"var(--muted)"}}>{s.fechaVenc}{dias<=30&&<span style={{marginLeft:3,fontSize:9}}>{dias<=0?"⚠️ Vencido":dias<=7?"⚠️ "+dias+"d":"⚡ "+dias+"d"}</span>}</span>}</td>
                <td><div style={{display:"flex",gap:5}}>
                  {esAdmin&&<button className="btn btn-secondary btn-sm" title="Ingreso de stock" onClick={()=>setEntrada({producto:p,cantidad:"",fechaVenc:"",costo:String(p.costo??""),proveedorId:((data.proveedores||[]).find(x=>(x.nombre||"").trim().toLowerCase()===(p.proveedor||"").trim().toLowerCase())||{}).id||"",factura:""})}>➕</button>}
                  <button className="btn btn-secondary btn-sm" title="Editar" onClick={()=>abrirEditar(p)}><Icon name="edit" size={12}/></button>
                  {!soloEditar&&<button className="btn btn-danger btn-sm" title="Eliminar" onClick={()=>setConfirmDel(p)}><Icon name="trash" size={12}/></button>}
                </div></td>
              </tr>);
            })}
          </tbody>
        </table></div>
      </div>

      {modal&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>{editando?"Editar producto":"Nuevo producto"}</h3><CloseBtn onClick={()=>{setModal(false);setEditando(null);}}/></div>
        {editando&&<div className="edit-banner">✏️ Editando: <strong>{editando.nombre}</strong></div>}
        <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",margin:"10px 0 6px"}}>Datos del producto</div>
        <div className="form-row">
          <div className="form-group"><label>Nombre</label><input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} placeholder="Ej: Coca Cola 500ml"/></div>
          <div className="form-group"><label>Fecha de registro</label><input type="date" value={form.fecha} onChange={e=>setForm({...form,fecha:e.target.value})}/></div>
        </div>
        {data.zonaActual?.modelo==="tienda"&&(()=>{const z=data.zonaActual;const r=precioZonaTienda(form.costoTienda,z);return(
          <div className="info-box" style={{marginBottom:10}}>
            <div style={{fontWeight:700,marginBottom:6}}>⛏️ {z.nombre}: precio según el minimarket</div>
            <div className="form-group" style={{marginBottom:6}}><label>Costo del minimarket (S/)</label><input type="number" step="0.01" value={form.costoTienda} onChange={e=>{const v=e.target.value;const rr=precioZonaTienda(v,z);setForm({...form,costoTienda:v,...(rr?{costo:String(rr.pagas),precioVenta:String(rr.precioMaq)}:{})});}} placeholder="Lo que le cuesta al minimarket"/></div>
            {r?<div style={{fontSize:12,lineHeight:1.7}}>Tú le pagas al minimarket: <strong>S/ {r.pagas.toFixed(2)}</strong> (costo +{+z.pctTienda||0}%)<br/>Precio en su tienda: <strong>S/ {r.precioTienda.toFixed(2)}</strong> (costo +{(+z.pctTienda||0)+(+z.pctMio||0)}%)<br/>Precio sugerido en la máquina: <strong>S/ {r.precioMaq.toFixed(2)}</strong> (+{+z.pctExtra||0}% extra)<br/>Tú ganas por unidad: <strong style={{color:"var(--green)"}}>S/ {r.ganas.toFixed(2)}</strong><br/><span style={{color:"var(--muted)"}}>Ya se llenaron el costo y el precio de abajo; puedes cambiarlos.</span></div>:<div style={{fontSize:11,color:"var(--muted)"}}>Escribe el costo del minimarket y se calculan solos tu costo y el precio de venta.</div>}
          </div>);})()}
        <div className="form-row">
          <div className="form-group"><label>Costo (S/)</label><input type="number" step="0.01" value={form.costo} onChange={e=>setForm({...form,costo:e.target.value})}/></div>
          <div className="form-group"><label>Margen (%)</label><input type="number" value={form.margen} onChange={e=>setForm({...form,margen:e.target.value})}/></div>
        </div>
        {form.costo&&form.margen&&<div className="info-box">Precio estimado: <strong>S/ {est(form.costo,form.margen)}</strong></div>}
        <div className="form-group"><label>Precio real de venta (puedes redondearlo)</label><input type="number" step="0.10" value={form.precioVenta} onChange={e=>setForm({...form,precioVenta:e.target.value})} placeholder={"Ej: "+(est(form.costo,form.margen)||"2.50")}/></div>
        {(()=>{const mr=mReal(form.costo,form.precioVenta);if(mr==null)return null;const g=+form.precioVenta-+form.costo;return <div className="info-box" style={{color:mr<0?"var(--red)":mr<40?"#f97316":mr<60?"var(--green)":"#2563eb"}}>% real que estás aplicando: <strong>{mr}%</strong> sobre el costo · ganas <strong>S/ {g.toFixed(2)}</strong> por unidad{mr<+form.margen-0.05?" (menos del "+form.margen+"% del estimado)":""}</div>;})()}
        <div className="form-group"><label>Proveedor</label>
          <select value={form.proveedor} onChange={e=>setForm({...form,proveedor:e.target.value})}>
            <option value="">Seleccionar...</option>
            {data.proveedores.map(p=><option key={p.id} value={p.nombre}>{p.nombre}</option>)}
          </select>
        </div>

        <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",margin:"14px 0 6px",paddingTop:10,borderTop:"1px solid rgba(245,158,11,.2)"}}>📦 Stock en almacén</div>
        {!!editando?<div style={{fontSize:11,color:"var(--muted)",marginBottom:8}}>{editando?"Corrige aquí la cantidad actual. Para sumar unidades usa el botón ➕ de la lista.":"Opcional: puedes dejarlo vacío y registrarlo después, editando el producto."}</div>:<div style={{fontSize:11,color:"var(--muted)",marginBottom:8}}>📦 El stock de un producto nuevo entra con <strong>«Ingresar lote»</strong> (con su comprobante). Aquí solo se crea el producto.</div>}
        <div className="form-row">
          {!!editando&&<div className="form-group"><label>{editando?"Cantidad en stock":"Cantidad inicial"}</label><input type="number" min="0" value={form.cantidad} onChange={e=>setForm({...form,cantidad:e.target.value})} placeholder="0" disabled={!esAdmin} title={esAdmin?"":"Solo el administrador puede cambiar cantidades. El stock entra con «📦 Nuevo lote»."}/>{!esAdmin&&<div style={{fontSize:10,color:"var(--muted)",marginTop:3}}>🔒 El stock entra solo con «📦 Nuevo lote» (comprobante). Solo el administrador ajusta cantidades.</div>}{!!editando&&lotesDe(data,editando.id,false).length>0&&<div style={{fontSize:10,color:"var(--muted)",marginTop:3}}>Si la cambias, se registra como ajuste de inventario en los lotes.</div>}</div>}
          <div className="form-group"><label>Stock mínimo</label><input type="number" min="0" value={form.minimo} onChange={e=>setForm({...form,minimo:e.target.value})} placeholder="10"/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Fecha de ingreso</label><input type="date" value={form.fechaReg||""} onChange={e=>setForm({...form,fechaReg:e.target.value})}/></div>
          <div className="form-group"><label>Fecha de vencimiento (opcional)</label><input type="date" value={form.fechaVenc||""} onChange={e=>setForm({...form,fechaVenc:e.target.value})}/></div>
        </div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button><button className="btn btn-primary" onClick={doSave} disabled={!form.nombre||!form.costo}>{editando?"Guardar cambios":"Guardar"}</button></div>
      </div></div>}

      {nuevoLote&&(()=>{
        const fl=nuevoLote.filas;
        const lista=(data.productos||[]).filter(p=>!nuevoLote.q||p.nombre.toLowerCase().includes(nuevoLote.q.toLowerCase())).sort((a,b)=>a.nombre.localeCompare(b.nombre));
        const conCant=Object.entries(fl).filter(([,f])=>+f.cantidad>0);
        const setFila=(pid,campo,v)=>setNuevoLote(n=>({...n,filas:{...n.filas,[pid]:{...(n.filas[pid]||{}),[campo]:v}}}));
        return(
        <div className="modal-overlay"><div className="modal" style={{maxWidth:760,width:"96%",maxHeight:"92vh",display:"flex",flexDirection:"column"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>📦 Nuevo lote</h3><CloseBtn onClick={()=>setNuevoLote(null)}/></div>
          <div style={{fontSize:11,color:"var(--muted)",marginBottom:10}}>Un lote = un recibo de un proveedor. Llena solo los productos que llegaron; los demás se dejan vacíos. Si no cambias el costo, se mantiene el actual.</div>
          <div className="form-row">
            <div className="form-group"><label>Proveedor</label>
              <select value={nuevoLote.proveedorId} onChange={e=>setNuevoLote({...nuevoLote,proveedorId:e.target.value})}>
                <option value="">— Elige el proveedor —</option>
                {(data.proveedores||[]).slice().sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||"")).map(pv=><option key={pv.id} value={pv.id}>{pv.nombre}</option>)}
              </select></div>
            <div className="form-group"><label>Tipo de comprobante</label>
              <select value={nuevoLote.tipo||"Factura"} onChange={e=>setNuevoLote({...nuevoLote,tipo:e.target.value})}>{["Factura","Boleta","Guía de remisión","Recibo","Otro"].map(t=><option key={t}>{t}</option>)}</select></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label>N° de comprobante *</label><input value={nuevoLote.factura} onChange={e=>setNuevoLote({...nuevoLote,factura:e.target.value})} placeholder="Ej.: F001-1234"/></div>
            <div className="form-group"><label>Fecha del comprobante *</label><input type="date" value={nuevoLote.fecha||""} onChange={e=>setNuevoLote({...nuevoLote,fecha:e.target.value})}/></div>
            <div className="form-group"><label>Total del comprobante (S/)</label><input type="number" step="0.01" value={nuevoLote.total||""} onChange={e=>setNuevoLote({...nuevoLote,total:e.target.value})} placeholder="Para verificar"/></div>
          </div>
          <div className="form-group"><input value={nuevoLote.q} onChange={e=>setNuevoLote({...nuevoLote,q:e.target.value})} placeholder="🔍 Buscar producto…"/></div>
          <div style={{overflowY:"auto",flex:1,border:"1px solid var(--border)",borderRadius:10}}>
            <table style={{width:"100%"}}>
              <thead><tr><th>Producto</th><th style={{width:90}}>Cantidad</th><th style={{width:110}}>Costo compra (S/)</th><th style={{width:110}}>Precio sugerido (S/)</th><th style={{width:80}}>% ganancia</th><th style={{width:150}}>Vencimiento (opcional)</th></tr></thead>
              <tbody>
                {lista.length===0&&<tr><td colSpan={6} style={{padding:20,textAlign:"center",color:"var(--muted)"}}>Sin productos</td></tr>}
                {lista.map(p=>{const f=fl[p.id]||{};const act=+f.cantidad>0;return(
                  <tr key={p.id} style={{background:act?"rgba(16,185,129,.07)":"transparent"}}>
                    <td><strong style={{fontSize:12}}>{p.nombre}</strong></td>
                    <td><input type="number" min="0" value={f.cantidad||""} onChange={e=>setFila(p.id,"cantidad",e.target.value)} placeholder="0" style={{width:"100%",padding:"6px 8px"}}/></td>
                    <td><input type="number" min="0" step="0.01" value={f.costo||""} onChange={e=>setFila(p.id,"costo",e.target.value)} placeholder="S/" style={{width:"100%",padding:"6px 8px"}}/></td>
                    <td><input type="number" min="0" step="0.01" value={f.precio||""} onChange={e=>setFila(p.id,"precio",e.target.value)} placeholder={p.precioVenta?String(p.precioVenta):"S/"} style={{width:"100%",padding:"6px 8px"}}/></td>
                    {(()=>{const c=+f.costo>0?+f.costo:(+p.costo||0);const pr=+f.precio>0?+f.precio:(+p.precioVenta||0);const real=+f.precio>0&&+f.costo>0;const g=c>0&&pr>0?(pr-c)/c*100:null;
                      return <td title={real?"Con el costo y el precio que escribiste":"Referencial: usa el costo y precio actuales del producto"} style={{fontSize:12,fontWeight:700,whiteSpace:"nowrap",color:g==null?"var(--muted)":(real?(g<20?"var(--red)":g<35?"#f59e0b":"var(--green)"):"var(--muted)")}}>{g==null?"—":g.toFixed(0)+"%"}{g!=null&&!real&&<span style={{fontSize:9,fontWeight:400}}> ref.</span>}</td>;})()}
                    <td><input type="date" value={f.fechaVenc||""} onChange={e=>setFila(p.id,"fechaVenc",e.target.value)} style={{width:"100%",padding:"6px 8px"}}/></td>
                  </tr>);})}
              </tbody>
            </table>
          </div>
          <div className="modal-actions" style={{marginTop:12,display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:12,color:"var(--muted)",marginRight:"auto"}}>{conCant.length} producto(s) · {conCant.reduce((t,[,f])=>t+(+f.cantidad||0),0)} unidades · suma S/ {conCant.reduce((t,[pid,f])=>{const pp=(data.productos||[]).find(x=>x.id===pid);return t+(+f.cantidad)*((+f.costo>0?+f.costo:(+pp?.costo||0)));},0).toFixed(2)}{nuevoLote.total!==""&&nuevoLote.total!=null?" de S/ "+(+nuevoLote.total).toFixed(2):""}</span>
            <button className="btn btn-secondary" onClick={()=>setNuevoLote(null)}>Cancelar</button>
            <button className="btn btn-primary" disabled={guardandoLote} onClick={guardarNuevoLote}>{guardandoLote?"Guardando…":"Guardar lote"}</button>
          </div>
        </div></div>);
      })()}

      {vaciar&&(()=>{const r=resumenVaciar();const ok=vaciar.texto.trim().toUpperCase()==="VACIAR";return(
        <div className="modal-overlay"><div className="modal" style={{maxWidth:440}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}><h3 style={{margin:0,color:"var(--red)"}}>🗑️ Confirmación final</h3><CloseBtn onClick={()=>!vaciar.haciendo&&setVaciar(null)}/></div>
          <div className="info-box" style={{borderColor:"var(--red)"}}>Se pondrán en <strong>0</strong> <strong>{r.uds}</strong> unidad(es) de <strong>{r.lts}</strong> lote(s), valor al costo <strong>S/ {r.val.toFixed(2)}</strong>. Los productos y el historial de lotes se conservan; cada lote queda con un ajuste «Vaciado total del stock». Para volver a tener stock tendrás que ingresar nuevos lotes.</div>
          <div className="form-group"><label>Escribe <strong>VACIAR</strong> para confirmar</label><input autoFocus value={vaciar.texto} onChange={e=>setVaciar({...vaciar,texto:e.target.value})} placeholder="VACIAR"/></div>
          <div className="modal-actions"><button className="btn btn-secondary" disabled={vaciar.haciendo} onClick={()=>setVaciar(null)}>Cancelar</button><button className="btn btn-danger" disabled={!ok||vaciar.haciendo} onClick={vaciarStock}>{vaciar.haciendo?"Vaciando…":"Sí, vaciar todo el stock"}</button></div>
        </div></div>);})()}

      {entrada&&(()=>{
        const s=stockDe(entrada.producto.id);
        const actual=s?(+s.cantidad||0):0;
        const n=+entrada.cantidad||0;
        return(
          <div className="modal-overlay"><div className="modal" style={{maxWidth:420}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>➕ Ingreso de stock</h3><CloseBtn onClick={()=>setEntrada(null)}/></div>
            <div className="edit-banner"><strong>{entrada.producto.nombre}</strong> · stock actual: <strong>{s?actual:"sin registrar"}</strong></div>
            <div className="form-group"><label>Unidades que ingresan</label><input type="number" min="1" autoFocus value={entrada.cantidad} onChange={e=>setEntrada({...entrada,cantidad:e.target.value})} placeholder="Ej: 24"/></div>
            <div className="form-row">
              <div className="form-group"><label>Precio de compra (S/ por unidad)</label><input type="number" step="0.01" value={entrada.costo} onChange={e=>setEntrada({...entrada,costo:e.target.value})}/></div>
              <div className="form-group"><label>Fecha de vencimiento</label><input type="date" value={entrada.fechaVenc} onChange={e=>setEntrada({...entrada,fechaVenc:e.target.value})}/></div>
            </div>
            <div className="form-group"><label>Proveedor</label><select value={entrada.proveedorId} onChange={e=>setEntrada({...entrada,proveedorId:e.target.value})}><option value="">Sin asignar</option>{(data.proveedores||[]).map(x=><option key={x.id} value={x.id}>{x.nombre}</option>)}</select></div>
            <div className="form-group"><label>N° de factura / guía (opcional)</label><input value={entrada.factura} onChange={e=>setEntrada({...entrada,factura:e.target.value})}/></div>
            <div className="info-box" style={{marginBottom:8}}>Se registra como un <strong>lote nuevo</strong>: así se compara precio, vencimiento y calidad por proveedor.</div>
            {n>0&&<div className="info-box">Nuevo stock: <strong>{actual+n}</strong> unidades</div>}
            <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setEntrada(null)}>Cancelar</button><button className="btn btn-primary" onClick={guardarEntrada} disabled={n<=0}>Registrar ingreso</button></div>
          </div></div>
        );
      })()}

      {confirmDel&&<ConfirmDelete texto={'¿Eliminar el producto "'+confirmDel.nombre+'" y su stock?'} onConfirm={()=>{eliminarProducto(confirmDel);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

function ListaPrecios({data}){
  const [busqueda,setBusqueda]=useState("");
  const pfiltrados=[...data.productos].sort((a,b)=>a.nombre.localeCompare(b.nombre)).filter(p=>!busqueda||p.nombre.toLowerCase().includes(busqueda.toLowerCase()));
  return(<div><div className="info-box">Precios de venta que debes cobrar al cargar las máquinas.</div><SearchBar value={busqueda} onChange={setBusqueda} placeholder="Buscar producto..." total={data.productos.length} filtrado={pfiltrados.length}/><div className="section"><div className="section-header"><h3>Precios de venta</h3></div><div className="table-wrap"><table><thead><tr><th>Producto</th><th>Proveedor</th><th>Precio de venta</th></tr></thead><tbody>{pfiltrados.map(p=>(<tr key={p.id}><td><strong>{p.nombre}</strong></td><td style={{color:"var(--muted)"}}>{p.proveedor}</td><td><span className="precio-real">{fmt(p.precioVenta||(p.costo*(1+p.margen/100)))}</span></td></tr>))}</tbody></table></div></div></div>);
}

// ─── PROVEEDORES ─────────────────────────────────────────────────────────────────
function Proveedores({data,save,del,soloEditar=false}){
  const [busqueda,setBusqueda]=useState("");
  const provFiltrados=[...data.proveedores].sort((a,b)=>a.nombre.localeCompare(b.nombre)).filter(p=>!busqueda||p.nombre.toLowerCase().includes(busqueda.toLowerCase())||p.contacto?.toLowerCase().includes(busqueda.toLowerCase()));
  const [modal,setModal]=useState(false);const [editando,setEditando]=useState(null);const [confirmDel,setConfirmDel]=useState(null);
  const EF={nombre:"",contacto:"",telefono:""};const [form,setForm]=useState(EF);
  const doSave=async()=>{
    if(!form.nombre)return;
    if(editando)await save("proveedores",editando.id,{...editando,...form});
    else{const id=uid();await save("proveedores",id,{id,...form});}
    setModal(false);setForm(EF);setEditando(null);
  };
  return(
    <div><SearchBar value={busqueda} onChange={setBusqueda} placeholder="Buscar proveedor..." total={data.proveedores.length} filtrado={provFiltrados.length}/>
  
      <div className="section">
        <div className="section-header"><h3>Proveedores</h3><button className="btn btn-primary btn-sm" onClick={()=>{setForm(EF);setEditando(null);setModal(true);}}><Icon name="plus" size={13}/> Agregar</button></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Empresa</th><th>Contacto</th><th>Teléfono</th><th>Productos</th><th>Acciones</th></tr></thead>
          <tbody>{provFiltrados.map(p=>(<tr key={p.id}>
            <td><strong>{p.nombre}</strong></td><td>{p.contacto}</td><td style={{color:"var(--muted)"}}>{p.telefono}</td>
            <td><span className="badge blue">{data.productos.filter(pr=>pr.proveedor===p.nombre).length}</span></td>
            <td><div style={{display:"flex",gap:5}}>
              <button className="btn btn-secondary btn-sm" onClick={()=>{setForm({nombre:p.nombre,contacto:p.contacto,telefono:p.telefono});setEditando(p);setModal(true);}}><Icon name="edit" size={12}/></button>
              {!soloEditar&&<button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(p)}><Icon name="trash" size={12}/></button>}
            </div></td>
          </tr>))}</tbody>
        </table></div>
      </div>
      {modal&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>{editando?"Editar proveedor":"Nuevo proveedor"}</h3><CloseBtn onClick={()=>{setModal(false);setEditando(null);}}/></div>
        {editando&&<div className="edit-banner">Editando: <strong>{editando.nombre}</strong></div>}
        <div className="form-group"><label>Empresa</label><input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})}/></div>
        <div className="form-row">
          <div className="form-group"><label>Contacto</label><input value={form.contacto} onChange={e=>setForm({...form,contacto:e.target.value})}/></div>
          <div className="form-group"><label>Teléfono</label><input value={form.telefono} onChange={e=>setForm({...form,telefono:e.target.value})}/></div>
        </div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button><button className="btn btn-primary" onClick={doSave}>{editando?"Guardar cambios":"Guardar"}</button></div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto={`¿Eliminar el proveedor "${confirmDel.nombre}"?`} onConfirm={()=>{del("proveedores",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── MÁQUINAS ─────────────────────────────────────────────────────────────────
function Maquinas({data,save,del,esAdmin,esAbastecedor=false,soloEditar=false}){
  const [modal,setModal]=useState(false);const [editando,setEditando]=useState(null);const [confirmDel,setConfirmDel]=useState(null);
  const [nuevoPos,setNuevoPos]=useState(null);
  const guardarNuevoPos=async()=>{
    if(!nuevoPos.nombre.trim()){alert("Ponle un nombre al POS.");return;}
    const n=(v)=>v===""||v==null?0:+v;const id=uid();
    await save("contratosPos",id,{id,nombre:nuevoPos.nombre.trim(),proveedor:nuevoPos.proveedor.trim(),idAfiliacion:"",tasaNacional:n(nuevoPos.tasa),tasaForaneaVisa:n(nuevoPos.tasa),tasaForaneaMc:n(nuevoPos.tasa),fijoOperacion:n(nuevoPos.fijo),alquilerMensual:n(nuevoPos.alquiler),igv:n(nuevoPos.igv),principal:false,activo:true,notas:""});
    setForm(f=>({...f,conPos:true,contratoPosId:id}));setNuevoPos(null);notificar("POS creado y asignado a esta máquina");
  };
  const EF={zona:"",nombre:"",ubicacion:"",alquiler:"",comercioAtento:"",conPos:false,comisionPos:String(COMISION_POS_DEFECTO),contratoPosId:"",simMensual:"20",pagoPos:"",pagoTelemetria:"",fechaInversion:"",lat:"",lng:"",margenGanancia:"40",costoInversion:"",tipo:"expendedora",activa:true};const [form,setForm]=useState(EF);
  const doSave=async()=>{
    if(!form.nombre||(form.activa&&!form.ubicacion))return;
    if((data.zonas||[]).length>0&&!form.zona){alert("Elige la zona de operación de la máquina.");return;}
    if(editando&&!!editando.activa!==!!form.activa&&!window.confirm("¿Estás seguro de que deseas cambiar la actividad de esta máquina de "+(editando.activa?"Trabajando":"Parada")+" a "+(form.activa?"Trabajando":"Parada")+"?"))return;
    const quiereCafetera=form.tipo==="cafetera";const maqExistente=editando;
    setModal(false);setForm(EF);setEditando(null);
    // Si es cafetera, se crea su ficha en Control de cafeteras (los insumos se llenan después, desde esa lista)
    const crearCafetera=async(maqId)=>{
      if((data.cafeteras||[]).some(c=>c.maquinaId===maqId))return;
      const cid=uid();await save("cafeteras",cid,{id:cid,nombre:String(form.nombre).trim(),ubicacion:form.ubicacion,maquinaId:maqId,insumosPendientes:true,margenGanancia:100,creadoEn:today()});
    };
    if(editando)await save("maquinas",editando.id,{...editando,zona:form.zona||editando.zona||ZONA_DEF,tipo:form.tipo||"expendedora",activa:!!form.activa,nombre:form.nombre,ubicacion:form.ubicacion,alquiler:+form.alquiler,comercioAtento:form.comercioAtento||"",conPos:!!form.conPos,comisionPos:form.conPos?(+form.comisionPos||0):0,contratoPosId:form.conPos?(form.contratoPosId||null):null,margenGanancia:form.margenGanancia===""?40:+form.margenGanancia,costoInversion:+form.costoInversion||0,simMensual:form.simMensual===""?20:+form.simMensual,pagoPos:+form.pagoPos||0,pagoTelemetria:+form.pagoTelemetria||0,fechaInversion:form.fechaInversion||null,lat:form.lat===""||form.lat==null?null:+form.lat,lng:form.lng===""||form.lng==null?null:+form.lng});
    else{const id=uid();await save("maquinas",id,{id,...(form.zona?{zona:form.zona}:{}),tipo:form.tipo||"expendedora",nombre:form.nombre,ubicacion:form.ubicacion,alquiler:+form.alquiler,comercioAtento:form.comercioAtento||"",conPos:!!form.conPos,comisionPos:form.conPos?(+form.comisionPos||0):0,contratoPosId:form.conPos?(form.contratoPosId||null):null,margenGanancia:form.margenGanancia===""?40:+form.margenGanancia,costoInversion:+form.costoInversion||0,simMensual:form.simMensual===""?20:+form.simMensual,pagoPos:+form.pagoPos||0,pagoTelemetria:+form.pagoTelemetria||0,fechaInversion:form.fechaInversion||null,lat:form.lat===""||form.lat==null?null:+form.lat,lng:form.lng===""||form.lng==null?null:+form.lng,activa:!!form.activa});if(quiereCafetera)await crearCafetera(id);}
    if(maqExistente&&quiereCafetera){
      const cafV=(data.cafeteras||[]).find(c=>c.maquinaId===maqExistente.id);
      if(cafV)await save("cafeteras",cafV.id,{...cafV,nombre:String(form.nombre).trim(),ubicacion:form.ubicacion});
      else await crearCafetera(maqExistente.id);
    }
  };
  const [confirmEstado,setConfirmEstado]=useState(null);
  const [filtroTipo,setFiltroTipo]=useState("todas");
  const esCaf=(m)=>m.tipo==="cafetera"||(data.cafeteras||[]).some(c=>c.maquinaId===m.id);
  const toggleActiva=async(m)=>save("maquinas",m.id,{...m,activa:!m.activa});
  const puedeVerAlquiler=esAdmin||soloEditar;
  // Abastecedor solo visualiza
  if(esAbastecedor){
    return(
      <div>
        <div className="view-only-badge"><Icon name="lock" size={14}/> Solo visualización — no puedes editar máquinas</div>
        <div className="section">
          <div className="section-header"><h3>Mis máquinas</h3></div>
          <div className="table-wrap"><table>
            <thead><tr><th>Máquina</th><th>Ubicación</th><th>Estado</th></tr></thead>
            <tbody>{data.maquinas.map(m=>(<tr key={m.id}><td><strong>{m.nombre}</strong></td><td style={{fontSize:11,color:"var(--muted)"}}>{m.ubicacion}{m.comercioAtento&&<div style={{fontSize:10,color:"var(--accent)",marginTop:2}}>🔗 {m.comercioAtento}</div>}</td><td><span className={`badge ${m.activa?"green":"red"}`}>{m.activa?"Trabajando":"Parada"}</span></td></tr>))}</tbody>
          </table></div>
        </div>
      </div>
    );
  }
  return(
    <div>
      {(()=>{
        const tot=data.maquinas.length,trab=data.maquinas.filter(m=>m.activa).length,par=tot-trab;
        const conPos=data.maquinas.filter(m=>m.conPos),sinPos=data.maquinas.filter(m=>!m.conPos);
        const tr=(l)=>l.filter(m=>m.activa).length;
        return(<div className="cards">
          <div className="card"><div className="card-label">Total registradas</div><div className="card-value blue">{tot}</div><div className="card-sub">máquinas</div></div>
          <div className="card"><div className="card-label">✅ Trabajando</div><div className="card-value green">{trab}</div><div className="card-sub">instaladas y vendiendo</div></div>
          <div className="card"><div className="card-label">⏸️ Paradas</div><div className="card-value amber">{par}</div><div className="card-sub">sin lugar / sin operar</div></div>
          <div className="card"><div className="card-label">💳 Con POS</div><div className="card-value blue">{conPos.length}</div><div className="card-sub">{tr(conPos)} trabajando</div></div>
          <div className="card"><div className="card-label">💵 Sin POS</div><div className="card-value">{sinPos.length}</div><div className="card-sub">{tr(sinPos)} trabajando</div></div>
        </div>);
      })()}
      <div className="section">
        <div className="section-header"><h3>Máquinas registradas</h3><button className="btn btn-primary btn-sm" onClick={()=>{setForm({...EF,zona:data.zonaActual?data.zonaActual.nombre:""});setEditando(null);setModal(true);}}><Icon name="plus" size={13}/> Agregar</button></div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",padding:"0 14px 10px",alignItems:"center",fontSize:12,color:"var(--muted)"}}>
          Mostrar:
          {[["todas","Todas",data.maquinas.length],["expendedoras","🥤 Expendedoras",data.maquinas.filter(m=>!esCaf(m)).length],["cafeteras","☕ Cafeteras",data.maquinas.filter(esCaf).length]].map(([k,l,n])=>(
            <button key={k} className={`btn btn-sm ${filtroTipo===k?"btn-primary":"btn-secondary"}`} onClick={()=>setFiltroTipo(k)}>{l} ({n})</button>
          ))}
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>#</th><th>Máquina</th><th>Tipo</th><th>Ubicación</th>{puedeVerAlquiler&&<th>Alquiler/mes</th>}<th>Ganancia</th><th>POS</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>{[...data.maquinas].filter(m=>filtroTipo==="todas"||(filtroTipo==="cafeteras"?esCaf(m):!esCaf(m))).sort((a,b)=>(b.activa?1:0)-(a.activa?1:0)).map((m,i)=>(<tr key={m.id} style={m.activa?undefined:{opacity:.75}}>
            <td style={{color:"var(--muted)",fontWeight:700}}>{i+1}</td>
            <td><strong>{m.nombre}</strong></td>
            <td>{(m.tipo==="cafetera"||(data.cafeteras||[]).some(c=>c.maquinaId===m.id))?<span className="badge amber">☕ Cafetera</span>:<span className="badge">🥤 Expendedora</span>}</td>
            <td style={{fontSize:11,color:"var(--muted)"}}>{m.ubicacion||"Por definir"}{(data.zonas||[]).length>1&&<div><span className="badge" style={{fontSize:9}}>{zonaDe(m)}</span></div>}</td>
            {puedeVerAlquiler&&<td style={{color:"var(--red)"}}>{fmt(m.alquiler)}</td>}
            <td>{m.margenGanancia!=null?m.margenGanancia:40}%</td>
            <td><div onClick={()=>save("maquinas",m.id,{...m,conPos:!m.conPos,comisionPos:!m.conPos?(+m.comisionPos||COMISION_POS_DEFECTO):(+m.comisionPos||0)})} title="Toca para cambiar entre Con POS y Sin POS" style={{cursor:"pointer",display:"inline-block"}}>{m.conPos?<span className="badge blue">POS {+m.comisionPos||0}%</span>:<span className="badge" style={{opacity:.7}}>Sin POS</span>}</div></td>
            <td><div onClick={()=>setConfirmEstado(m)} style={{display:"inline-flex",alignItems:"center",gap:5,cursor:"pointer",padding:"3px 9px",borderRadius:20,fontSize:10,fontWeight:700,userSelect:"none",background:m.activa?"rgba(16,185,129,.15)":"rgba(239,68,68,.15)",color:m.activa?"var(--green)":"var(--red)"}}><span style={{width:6,height:6,borderRadius:"50%",background:m.activa?"var(--green)":"var(--red)",display:"inline-block"}}/>{m.activa?"Trabajando":"Parada"}</div></td>
            <td><div style={{display:"flex",gap:5}}>
              <button className="btn btn-secondary btn-sm" onClick={()=>{setForm({zona:m.zona||ZONA_DEF,nombre:m.nombre,ubicacion:m.ubicacion,alquiler:String(m.alquiler),comercioAtento:m.comercioAtento||"",conPos:!!m.conPos,comisionPos:String(m.comisionPos||COMISION_POS_DEFECTO),contratoPosId:m.contratoPosId||"",margenGanancia:String(m.margenGanancia!=null?m.margenGanancia:40),costoInversion:m.costoInversion?String(m.costoInversion):"",simMensual:String(m.simMensual!=null?m.simMensual:20),pagoPos:m.pagoPos?String(m.pagoPos):"",pagoTelemetria:m.pagoTelemetria?String(m.pagoTelemetria):"",fechaInversion:m.fechaInversion||"",lat:m.lat!=null?String(m.lat):"",lng:m.lng!=null?String(m.lng):"",tipo:m.tipo||((data.cafeteras||[]).some(c=>c.maquinaId===m.id)?"cafetera":"expendedora"),activa:m.activa!==false});setEditando(m);setModal(true);}}><Icon name="edit" size={12}/> Editar</button>
              {!soloEditar&&<button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(m)}><Icon name="trash" size={12}/></button>}
            </div></td>
          </tr>))}</tbody>
        </table></div>
      </div>
      {modal&&<div className="modal-overlay"><div className="modal">
        <h3>{editando?"Editar máquina":"Nueva máquina"}</h3>
        {editando&&<div className="edit-banner">✏️ Editando: <strong>{editando.nombre}</strong></div>}
        <div className="form-group"><label>Nombre / Código</label><input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} placeholder="Ej: Máquina D4"/></div>
        <div className="form-group"><label>Estado de la máquina</label>
          <div style={{display:"flex",gap:8}}>
            {[[true,"✅ Trabajando"],[false,"⏸️ Parada"]].map(([v,l])=>(
              <button key={l} type="button" className={`btn btn-sm ${!!form.activa===v?"btn-primary":"btn-secondary"}`} onClick={()=>setForm({...form,activa:v})}>{l}</button>
            ))}
          </div>
          <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>{form.activa?"La máquina está instalada y vendiendo.":"Parada: queda registrada sin ubicación obligatoria y no cuenta en Dashboard, rentabilidad ni alquiler. Cuando encuentres lugar, edítala y cámbiala a Trabajando."}</div>
        </div>
        {(data.zonas||[]).length>0&&<div className="form-group"><label>Zona de operación *</label><select value={form.zona||""} onChange={e=>setForm({...form,zona:e.target.value})} style={!form.zona?{borderColor:"var(--red)"}:undefined}><option value="">Elegir zona…</option>{data.zonas.map(z=><option key={z.id} value={z.nombre}>{z.nombre}</option>)}</select><div style={{fontSize:10,color:"var(--muted)",marginTop:3}}>La máquina solo aparece y trabaja dentro de esta zona.</div></div>}
        <div className="form-group"><label>Ubicación{!form.activa&&" (opcional mientras esté parada)"}</label><input value={form.ubicacion} onChange={e=>setForm({...form,ubicacion:e.target.value})} placeholder={form.activa?"Ej: CC Real Plaza - Piso 2":"Por definir"}/></div>
        <CampoCoordenadas lat={form.lat} lng={form.lng} onChange={(la,ln)=>setForm(f=>({...f,lat:la,lng:ln}))}/>
        <div className="form-group"><label>Alquiler mensual (S/)</label><input type="number" step="0.01" value={form.alquiler} onChange={e=>setForm({...form,alquiler:e.target.value})}/></div>
        <div className="form-group"><label>Costo de la máquina / inversión (S/)</label><input type="number" step="0.01" min="0" value={form.costoInversion} onChange={e=>setForm({...form,costoInversion:e.target.value})} placeholder="Lo que costó comprar e instalar la máquina"/>
          <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>Sirve para calcular en cuántos meses se recupera la inversión (se ve en Rentabilidad).</div></div>
        <div className="form-row">
          <div className="form-group"><label>Pago del POS (S/, único)</label><input type="number" step="0.01" min="0" value={form.pagoPos} onChange={e=>setForm({...form,pagoPos:e.target.value})} placeholder="Lo que pagaste por el terminal"/></div>
          <div className="form-group"><label>Pago de telemetría (S/, único)</label><input type="number" step="0.01" min="0" value={form.pagoTelemetria} onChange={e=>setForm({...form,pagoTelemetria:e.target.value})} placeholder="Lo que pagaste por la telemetría"/></div>
        </div>
        <div className="form-group"><label>Fecha de la inversión (compra de la máquina)</label><input type="date" value={form.fechaInversion||""} onChange={e=>setForm({...form,fechaInversion:e.target.value})}/></div>
        <div style={{fontSize:11,color:"var(--muted)",marginTop:-6,marginBottom:10}}>Inversión total de esta máquina: <strong>S/ {inversionTotal({costoInversion:form.costoInversion,pagoPos:form.pagoPos,pagoTelemetria:form.pagoTelemetria}).toFixed(2)}</strong> (máquina + POS + telemetría). Con ese total se calculan los meses para recuperarla.</div>
        <div className="form-group"><label>Tipo de máquina</label>
          {(()=>{const bloq=!!(editando&&(data.cafeteras||[]).some(c=>c.maquinaId===editando.id));return(<>
            <div style={{display:"flex",gap:8}}>
              {[["expendedora","🥤 Expendedora"],["cafetera","☕ Cafetera"]].map(([v,l])=>(
                <button key={v} type="button" disabled={bloq&&v!=="cafetera"} className={`btn btn-sm ${form.tipo===v?"btn-primary":"btn-secondary"}`} onClick={()=>setForm({...form,tipo:v})}>{l}</button>
              ))}
            </div>
            <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>{bloq?"Esta cafetera ya tiene su ficha de insumos en Control de cafeteras, por eso no se puede cambiar a expendedora.":form.tipo==="cafetera"?"Al guardar se crea su ficha en Control de cafeteras con el aviso «Falta cargar insumos»; ahí la eliges y llenas los costos de los insumos.":"Las cafeteras también se registran aquí; elige «Cafetera» para que se cree su control de insumos."}</div>
          </>);})()}
        </div>
        <div className="form-group"><label>% de ganancia que se aplica a los productos</label>
          <input type="number" step="0.1" min="0" value={form.margenGanancia} onChange={e=>setForm({...form,margenGanancia:e.target.value})}/>
          <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>Normalmente 40% (en algunas máquinas 30%). Se suma al costo para el precio de venta y se usa para estimar el costo cuando todavía no hay planograma.</div>
        </div>
        <div className="form-group"><label>Medio de cobro</label>
          <div style={{display:"flex",gap:8}}>
            {[[true,"Con POS"],[false,"Sin POS"]].map(([v,l])=>(
              <button key={l} type="button" className={`btn btn-sm ${!!form.conPos===v?"btn-primary":"btn-secondary"}`} onClick={()=>setForm({...form,conPos:v})}>{l}</button>
            ))}
          </div>
          {form.conPos?<div style={{marginTop:8,fontSize:11,color:"var(--muted)",lineHeight:1.5}}>
            <label style={{fontSize:11}}>Contrato del POS</label>
            <select value={form.contratoPosId||""} onChange={e=>setForm({...form,contratoPosId:e.target.value})}>
              <option value="">Contrato principal ({tarifaPOS(null).nombre})</option>
              {(data.contratosPos||[]).filter(c=>c.activo!==false).map(c=><option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            {!nuevoPos&&<button type="button" className="btn btn-secondary btn-sm" style={{marginTop:6}} onClick={()=>setNuevoPos({nombre:"",proveedor:"",tasa:"",fijo:"",alquiler:"",igv:"18"})}>➕ Crear otro POS (otro proveedor)</button>}
            {nuevoPos&&<div style={{marginTop:8,padding:10,border:"1px dashed var(--accent)",borderRadius:8,background:"rgba(245,158,11,.05)"}}>
              <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",marginBottom:6}}>NUEVO POS (tarifas sin IGV)</div>
              <div className="form-row">
                <div className="form-group"><label>Nombre</label><input value={nuevoPos.nombre} onChange={e=>setNuevoPos({...nuevoPos,nombre:e.target.value})} placeholder="Ej.: Izipay – máquinas nuevas"/></div>
                <div className="form-group"><label>Proveedor</label><input value={nuevoPos.proveedor} onChange={e=>setNuevoPos({...nuevoPos,proveedor:e.target.value})} placeholder="Ej.: Izipay"/></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Comisión (%)</label><input type="number" step="0.01" min="0" value={nuevoPos.tasa} onChange={e=>setNuevoPos({...nuevoPos,tasa:e.target.value})}/></div>
                <div className="form-group"><label>Fijo por operación (S/)</label><input type="number" step="0.01" min="0" value={nuevoPos.fijo} onChange={e=>setNuevoPos({...nuevoPos,fijo:e.target.value})}/></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Alquiler mensual (S/)</label><input type="number" step="0.01" min="0" value={nuevoPos.alquiler} onChange={e=>setNuevoPos({...nuevoPos,alquiler:e.target.value})}/></div>
                <div className="form-group"><label>IGV (%)</label><input type="number" step="1" min="0" value={nuevoPos.igv} onChange={e=>setNuevoPos({...nuevoPos,igv:e.target.value})}/></div>
              </div>
              <div style={{display:"flex",gap:8}}><button type="button" className="btn btn-primary btn-sm" onClick={guardarNuevoPos}>Crear y asignar</button><button type="button" className="btn btn-secondary btn-sm" onClick={()=>setNuevoPos(null)}>Cancelar</button></div>
              <div style={{fontSize:11,color:"var(--muted)",marginTop:6}}>Puedes completar o corregir el resto (foránea, notas) en Ventas y cobros → POS → Contratos POS.</div>
            </div>}
            <div className="form-group" style={{marginTop:8}}><label style={{fontSize:11}}>SIM del POS (S/ al mes)</label><input type="number" step="0.01" min="0" value={form.simMensual??""} onChange={e=>setForm({...form,simMensual:e.target.value})}/></div>
            <div style={{marginTop:4}}>Comisión: <strong>{tarifaPOS({conPos:true,contratoPosId:form.contratoPosId}).tasa}% + S/ {tarifaPOS({conPos:true,contratoPosId:form.contratoPosId}).fijo.toFixed(2)} por venta con tarjeta o QR</strong>, más alquiler del POS (S/ {tarifaPOS({conPos:true,contratoPosId:form.contratoPosId}).mensual.toFixed(2)} al mes) e IGV. Se edita en Cobranzas → Contratos POS. El efectivo no paga comisión.</div>
          </div>:<div style={{fontSize:11,color:"var(--muted)",marginTop:6}}>Sin comisión.</div>}
        </div>
        <div className="form-group"><label>Número de comercio Atento (opcional)</label>
          <input value={form.comercioAtento||""} onChange={e=>setForm({...form,comercioAtento:e.target.value})}
            placeholder="Ej: 651066277 — para importar CSV automáticamente"/>
          <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>Encuéntralo en Atento → Monitorización → columna Comercio</div>
        </div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button><button className="btn btn-primary" onClick={doSave}>{editando?"Guardar cambios":"Crear"}</button></div>
      </div></div>}
      {confirmEstado&&(()=>{
        const m=confirmEstado,aParada=!!m.activa;
        return(<div className="modal-overlay"><div className="modal" style={{maxWidth:420}}>
          <h3 style={{margin:"0 0 8px"}}>{aParada?"⏸️ Pasar a Parada":"✅ Pasar a Trabajando"}</h3>
          <p style={{fontSize:14,margin:"0 0 10px"}}>¿Estás seguro de que deseas cambiar la actividad de <strong>{String(m.nombre).trim()}</strong> de <strong>{aParada?"Trabajando":"Parada"}</strong> a <strong>{aParada?"Parada":"Trabajando"}</strong>?</p>
          <p style={{fontSize:12,color:"var(--muted)",margin:"0 0 14px"}}>{aParada?"Una máquina parada deja de aparecer en listas, Dashboard, rentabilidad y reportes. Sus datos no se borran.":"La máquina volverá a aparecer en todas las listas y reportes."}</p>
          <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setConfirmEstado(null)}>Cancelar</button><button className="btn btn-primary" onClick={async()=>{await toggleActiva(m);setConfirmEstado(null);}}>Sí, cambiar</button></div>
        </div></div>);
      })()}
      {confirmDel&&<ConfirmDelete texto={`¿Eliminar la máquina "${confirmDel.nombre}"?`} onConfirm={()=>{del("maquinas",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── STOCK ──────────────────────────────────────────────────────────────────────
function Stock({data,save,del,soloLectura=false,esAdmin=false}){
  const [busqueda,setBusqueda]=useState("");
  const stockFiltrado=[...data.stock].sort((a,b)=>{const pa=data.productos.find(p=>p.id===a.productoId);const pb=data.productos.find(p=>p.id===b.productoId);return(pa?.nombre||"").localeCompare(pb?.nombre||"");}).filter(s=>{const p=data.productos.find(p=>p.id===s.productoId);return !busqueda||p?.nombre.toLowerCase().includes(busqueda.toLowerCase());});
  const [modal,setModal]=useState(false);const [editando,setEditando]=useState(null);const [confirmDel,setConfirmDel]=useState(null);
  const EF={productoId:"",cantidad:"",minimo:"",fechaVenc:"",fechaReg:""};const [form,setForm]=useState(EF);
  const doSave=()=>{
    if(editando){
      save("stock",editando.id,{...editando,cantidad:+form.cantidad,minimo:+form.minimo,fechaVenc:form.fechaVenc||null,fechaReg:form.fechaReg||editando.fechaReg||null});
      const prod=data.productos.find(p=>p.id===editando.productoId);
      if(prod&&form.nombreProducto&&form.nombreProducto!==prod.nombre)save("productos",prod.id,{...prod,nombre:form.nombreProducto});
    } else {
      if(!form.productoId||!form.cantidad)return;
      const existe=data.stock.find(s=>s.productoId===form.productoId);
      if(existe)save("stock",existe.id,{...existe,cantidad:existe.cantidad+ +form.cantidad,fechaVenc:form.fechaVenc||existe.fechaVenc||null});
      else{const id=uid();save("stock",id,{id,productoId:form.productoId,cantidad:+form.cantidad,minimo:+form.minimo||10,fechaVenc:form.fechaVenc||null,fechaReg:form.fechaReg||null});}
    }
    setModal(false);setForm(EF);setEditando(null);
  };
  const abrirEditar=(s)=>{const prod=data.productos.find(p=>p.id===s.productoId);setForm({productoId:s.productoId,nombreProducto:prod?.nombre||"",cantidad:String(s.cantidad),minimo:String(s.minimo),fechaVenc:s.fechaVenc||"",fechaReg:s.fechaReg||""});setEditando(s);setModal(true);};
  return(
    <div>
      <div className="section">
        <div className="section-header">
          <h3>Stock del almacén</h3>
          {!soloLectura&&<button className="btn btn-primary btn-sm" onClick={()=>{setForm(EF);setEditando(null);setModal(true);}}><Icon name="plus" size={13}/> Entrada</button>}
        </div>
        {soloLectura&&<div className="view-only-badge" style={{margin:"12px 16px 0"}}><Icon name="lock" size={13}/> Solo visualización</div>}
        <div style={{padding:"0 16px 12px"}}><SearchBar value={busqueda} onChange={setBusqueda} placeholder="Buscar producto en stock..." total={data.stock.length} filtrado={stockFiltrado.length}/></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Producto</th><th>F.Ingreso</th><th>F.Vencimiento</th><th>Cantidad</th><th>Mínimo</th><th>Estado</th>{!soloLectura&&<th>Acciones</th>}</tr></thead>
          <tbody>{stockFiltrado.map(s=>{
            const prod=data.productos.find(p=>p.id===s.productoId);
            const bajo=s.cantidad<=s.minimo;
            return(<tr key={s.id}>
              <td><strong>{prod?.nombre||"—"}</strong></td>
              <td style={{color:"var(--muted)",fontSize:11}}>{s.fechaReg||"—"}</td>
              <td>{(()=>{if(!s.fechaVenc)return<span style={{color:"var(--muted)",fontSize:11}}>—</span>;const dias=Math.ceil((new Date(s.fechaVenc)-new Date())/(1000*60*60*24));return<span style={{fontSize:11,fontWeight:600,color:dias<=7?"var(--red)":dias<=30?"var(--accent)":"var(--muted)"}}>{s.fechaVenc}{dias<=30&&<span style={{marginLeft:4,fontSize:9}}>{dias<=0?"⚠️ Vencido":dias<=7?`⚠️ ${dias}d`:`⚡ ${dias}d`}</span>}</span>;})()}</td>
                            <td style={{fontSize:15,fontWeight:700,color:bajo?"var(--red)":"var(--text)"}}>{s.cantidad}</td>
              <td style={{color:"var(--muted)"}}>{s.minimo}</td>
              <td><span className={`badge ${bajo?"red":s.cantidad>s.minimo*2?"green":"amber"}`}>{bajo?"Stock bajo":s.cantidad>s.minimo*2?"OK":"Moderado"}</span></td>
              {!soloLectura&&<td><div style={{display:"flex",gap:5}}>
                <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(s)}><Icon name="edit" size={12}/> Editar</button>
                {esAdmin&&<button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(s)}><Icon name="trash" size={12}/></button>}
              </div></td>}
            </tr>);
          })}</tbody>
        </table></div>
      </div>
      {!soloLectura&&modal&&<div className="modal-overlay"><div className="modal">
        <h3>{editando?"Editar stock":"Entrada de stock"}</h3>
        {editando&&<div className="edit-banner">Editando producto en stock</div>}
        {editando
          ?<><div className="form-group"><label>Nombre del producto</label><input value={form.nombreProducto||""} onChange={e=>setForm({...form,nombreProducto:e.target.value})}/></div>
             <div className="form-row">
               <div className="form-group"><label>Cantidad en stock</label><input type="number" value={form.cantidad} onChange={e=>setForm({...form,cantidad:e.target.value})}/></div>
               <div className="form-group"><label>Stock mínimo</label><input type="number" value={form.minimo} onChange={e=>setForm({...form,minimo:e.target.value})}/></div>
             </div>
             <div className="form-row"><div className="form-group"><label>Fecha de ingreso</label><input type="date" value={form.fechaReg||""} onChange={e=>setForm({...form,fechaReg:e.target.value})}/></div><div className="form-group"><label>Fecha de vencimiento (opcional)</label><input type="date" value={form.fechaVenc||""} onChange={e=>setForm({...form,fechaVenc:e.target.value})}/></div></div></>
          :<><div className="form-group"><label>Producto</label>
               <select value={form.productoId} onChange={e=>setForm({...form,productoId:e.target.value})}>
                 <option value="">Seleccionar...</option>
                 {data.productos.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
               </select>
             </div>
             <div className="form-row">
               <div className="form-group"><label>Cantidad a ingresar</label><input type="number" value={form.cantidad} onChange={e=>setForm({...form,cantidad:e.target.value})}/></div>
               <div className="form-group"><label>Stock mínimo</label><input type="number" value={form.minimo} onChange={e=>setForm({...form,minimo:e.target.value})} placeholder="10"/></div>
             </div>
             <div className="form-row"><div className="form-group"><label>Fecha de ingreso</label><input type="date" value={form.fechaReg||""} onChange={e=>setForm({...form,fechaReg:e.target.value})}/></div><div className="form-group"><label>Fecha de vencimiento (opcional)</label><input type="date" value={form.fechaVenc||""} onChange={e=>setForm({...form,fechaVenc:e.target.value})}/></div></div></>
        }
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button><button className="btn btn-primary" onClick={doSave}>{editando?"Guardar cambios":"Registrar"}</button></div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto={`¿Eliminar el registro de stock de "${data.productos.find(p=>p.id===confirmDel.productoId)?.nombre}"?`} onConfirm={()=>{del("stock",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── TRASLADOS con fecha, edición y borrado ─────────────────────────────────────
function Traslados({data,save,saveMulti,del,usuario,esAdmin=false,soloLectura=false,recargar=null}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [maquinasSelec,setMaquinasSelec]=useState([]);
  const [fechaReg,setFechaReg]=useState(today());
  const [items,setItems]=useState([{productoId:"",cantidad:"",loteId:""}]);
  const [mes,setMes]=useState(mesActual());
  const [formEdit,setFormEdit]=useState({fecha:"",maquinaId:"",productoId:"",cantidad:""});
  const maqActivas=data.maquinas.filter(m=>m.activa);
  const toggleMaqSelec=(id)=>setMaquinasSelec(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  const addItem=()=>setItems(i=>[...i,{productoId:"",cantidad:"",loteId:""}]);
  const removeItem=idx=>setItems(i=>i.filter((_,j)=>j!==idx));
  const setItem=(idx,f,v)=>setItems(i=>i.map((r,j)=>{
    if(j!==idx)return r;
    if(f==="productoId"){const ls=lotesDe(data,v);return{...r,productoId:v,loteId:ls.length?ls[0].id:""};} // sugiere el lote que vence primero
    return{...r,[f]:v};
  }));
  const abrirEditar=(t)=>{setFormEdit({fecha:t.fecha,maquinaId:t.maquinaId,productoId:t.productoId,cantidad:String(t.cantidad)});setEditando(t);};
  const doGuardarEdicion=async()=>{
    if(!editando)return;
    save("traslados",editando.id,{...editando,fecha:formEdit.fecha,maquinaId:formEdit.maquinaId,productoId:formEdit.productoId,cantidad:+formEdit.cantidad});
    setEditando(null);
  };
  const doSave=async()=>{
    if(maquinasSelec.length===0)return;
    const valid=items.filter(it=>it.productoId&&it.cantidad);
    if(!valid.length)return;
    // Cada producto con lotes exige elegir de qué lote sale y que alcance para todas las máquinas
    for(const it of valid){
      const ls=lotesDe(data,it.productoId);
      if(ls.length){
        const l=ls.find(x=>x.id===it.loteId);
        const prod=data.productos.find(p=>p.id===it.productoId);
        if(!l){alert("Elige el lote de "+(prod?.nombre||"producto"));return;}
        if(+it.cantidad*maquinasSelec.length>l.cantidadActual){alert("El lote elegido de "+(prod?.nombre||"producto")+" solo tiene "+l.cantidadActual+" unidades y necesitas "+(+it.cantidad*maquinasSelec.length)+".");return;}
      }
    }
    const ops=[];
    try{
      for(const it of valid){
        const conLote=lotesDe(data,it.productoId).some(x=>x.id===it.loteId);
        for(const maqId of maquinasSelec){
          const tId=uid();
          if(conLote)await moverLoteRPC({loteId:it.loteId,tipo:"traslado",cantidad:+it.cantidad,fecha:fechaReg,maquinaId:maqId,usuario});
          ops.push(["traslados",tId,{id:tId,fecha:fechaReg,maquinaId:maqId,productoId:it.productoId,cantidad:+it.cantidad,responsable:usuario,loteId:conLote?it.loteId:null}]);
        }
        if(!conLote){
          const si=data.stock.find(s=>s.productoId===it.productoId);
          if(si){const total=+it.cantidad*maquinasSelec.length;ops.push(["stock",si.id,{...si,cantidad:Math.max(0,si.cantidad-total)}]);}
        }
      }
      await saveMulti(ops);
      notificar("Traslado registrado");
      if(recargar)await recargar();
    }catch(err){alert("No se pudo registrar el traslado: "+(err.message||""));return;}
    setModal(false);setMaquinasSelec([]);setFechaReg(today());setItems([{productoId:"",cantidad:"",loteId:""}]);
  };
  const trasladosMes=data.traslados.filter(t=>t.fecha?.startsWith(mes));
  const grupos={};
  [...trasladosMes].reverse().forEach(t=>{
    const key=`${t.fecha}__${t.maquinaId}__${t.id}`;
    grupos[key]={...t};
  });
  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      {soloLectura&&<div className="view-only-badge"><Icon name="lock" size={14}/> Solo visualización — no puedes registrar traslados</div>}
      <div className="section">
        <div className="section-header"><h3>Traslados — {nombreMes(mes)}</h3>{!soloLectura&&<button className="btn btn-primary btn-sm" onClick={()=>setModal(true)}><Icon name="plus" size={13}/> Registrar</button>}</div>
        <div className="table-wrap"><table>
          <thead><tr><th>Fecha</th><th>Máquina</th><th>Producto</th><th>Cantidad</th><th>Responsable</th>{!soloLectura&&<th>Acciones</th>}</tr></thead>
          <tbody>
            {Object.values(grupos).length===0
              ?<tr><td colSpan={6} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin traslados en {nombreMes(mes)}</td></tr>
              :Object.values(grupos).map(t=>{
                const maq=data.maquinas.find(m=>m.id===t.maquinaId);
                const prod=data.productos.find(p=>p.id===t.productoId);
                return(<tr key={t.id}>
                  <td style={{color:"var(--muted)"}}>{t.fecha}</td>
                  <td><strong>{maq?.nombre||"—"}</strong><br/><span style={{fontSize:10,color:"var(--muted)"}}>{maq?.ubicacion}</span></td>
                  <td>{prod?.nombre||"—"}{t.loteId&&(()=>{const l=(data.lotes||[]).find(x=>x.id===t.loteId);return l?<div style={{fontSize:10,color:"var(--muted)"}}>Lote: {l.proveedorNombre} · vence {l.fechaVencimiento||"s/f"}</div>:null;})()}</td>
                  <td><span className="badge blue">{t.cantidad} uds</span></td>
                  <td style={{color:"var(--muted)"}}>{t.responsable}{t.origenStockMaquina&&<span style={{marginLeft:5,fontSize:9,padding:"1px 6px",borderRadius:10,background:"rgba(59,130,246,.15)",color:"var(--accent2)",fontWeight:700}}>Stock máq.</span>}</td>
                  {!soloLectura&&<td><div style={{display:"flex",gap:5}}>
                    <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(t)}><Icon name="edit" size={12}/></button>
                    {esAdmin&&<button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(t)}><Icon name="trash" size={12}/></button>}
                  </div></td>}
                </tr>);
              })
            }
          </tbody>
        </table></div>
      </div>
      {/* Modal nuevo traslado */}
      {modal&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>Registrar traslado</h3><CloseBtn onClick={()=>{setModal(false);}}/></div>
        <div className="form-row">
          <div className="form-group"><label>Fecha del traslado</label><input type="date" value={fechaReg} onChange={e=>setFechaReg(e.target.value)}/></div>
        </div>
        <div className="form-group">
          <label>Máquinas destino — selecciona una o varias activas</label>
          <div className="maq-check">
            {maqActivas.map(m=>(
              <div key={m.id} className={`maq-check-item ${maquinasSelec.includes(m.id)?"checked":""}`} onClick={()=>toggleMaqSelec(m.id)}>
                <input type="checkbox" checked={maquinasSelec.includes(m.id)} onChange={()=>toggleMaqSelec(m.id)}/>
                <div><div style={{fontSize:12,fontWeight:600}}>{m.nombre}</div><div style={{fontSize:10,color:"var(--muted)"}}>{m.ubicacion}</div></div>
              </div>
            ))}
          </div>
          {maquinasSelec.length>0&&<div style={{marginTop:6,fontSize:11,color:"var(--accent)"}}>✓ {maquinasSelec.length} máquina(s) seleccionada(s)</div>}
        </div>
        <div className="form-group">
          <label>Productos trasladados</label>
          <div style={{background:"var(--surface2)",borderRadius:9,padding:10,border:"1px solid var(--border)"}}>
            {items.map((it,idx)=>(
              <div key={idx} className="prod-row">
                <select value={it.productoId} onChange={e=>setItem(idx,"productoId",e.target.value)}>
                  <option value="">Seleccionar...</option>
                  {[...data.productos].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(p=>{const s=data.stock.find(s=>s.productoId===p.id);return<option key={p.id} value={p.id}>{p.nombre} (stock:{s?.cantidad||0})</option>;})}
                </select>
                <input type="number" value={it.cantidad} onChange={e=>setItem(idx,"cantidad",e.target.value)} placeholder="0"/>
                <button className="btn btn-danger btn-sm" style={{padding:"5px 7px"}} onClick={()=>removeItem(idx)} disabled={items.length===1}>✕</button>
                {it.productoId&&lotesDe(data,it.productoId).length>0&&<select style={{flexBasis:"100%",marginTop:4}} value={it.loteId} onChange={e=>setItem(idx,"loteId",e.target.value)}>
                  <option value="">Elegir lote...</option>
                  {lotesDe(data,it.productoId).map(l=><option key={l.id} value={l.id}>{etiquetaLote(l)}</option>)}
                </select>}
              </div>
            ))}
            <button className="add-prod-btn" onClick={addItem}><Icon name="plus" size={12}/> Agregar producto</button>
          </div>
        </div>
        {maquinasSelec.length>1&&items.some(it=>it.productoId&&it.cantidad)&&<div className="info-box" style={{marginBottom:8}}>Se registrará el mismo traslado para las {maquinasSelec.length} máquinas. El stock se descontará {maquinasSelec.length} veces por producto.</div>}
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="btn btn-primary" onClick={doSave}>Registrar traslado</button></div>
      </div></div>}
      {/* Modal editar traslado */}
      {editando&&<div className="modal-overlay"><div className="modal">
        <h3>Editar traslado</h3>
        <div className="edit-banner">Editando traslado del {editando.fecha}</div>
        <div className="form-row">
          <div className="form-group"><label>Fecha</label><input type="date" value={formEdit.fecha} onChange={e=>setFormEdit({...formEdit,fecha:e.target.value})}/></div>
          <div className="form-group"><label>Máquina (activas)</label>
            <select value={formEdit.maquinaId} onChange={e=>setFormEdit({...formEdit,maquinaId:e.target.value})}>
              {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group"><label>Producto</label>
          <select value={formEdit.productoId} onChange={e=>setFormEdit({...formEdit,productoId:e.target.value})}>
            {data.productos.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Cantidad</label><input type="number" value={formEdit.cantidad} disabled={!!editando?.loteId} onChange={e=>setFormEdit({...formEdit,cantidad:e.target.value})}/></div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setEditando(null)}>Cancelar</button><button className="btn btn-primary" onClick={doGuardarEdicion}>Guardar cambios</button></div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto={confirmDel.loteId?"¿Eliminar este traslado? Las unidades vuelven a su lote.":"¿Eliminar este traslado? El stock no se revertirá automáticamente."} onConfirm={async()=>{
        const t=confirmDel;setConfirmDel(null);
        if(t.loteId){const {error}=await supabase.rpc("reponer_lote",{p_lote_id:t.loteId,p_cantidad:+t.cantidad,p_fecha:ahoraLocal().fecha,p_maquina_id:t.maquinaId||null,p_usuario:usuario||"",p_nota:"Traslado eliminado"});if(error){alert("No se pudo devolver al lote: "+error.message);return;}}
        await del("traslados",t.id);
        if(t.loteId&&recargar)await recargar();
      }} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── VENTAS con fecha, edición y borrado ──────────────────────────────────────
function Ventas({data,save,del,esAdmin=false,soloLectura=false}){
  const [modal,setModal]=useState(false);
  const [editandoVenta,setEditandoVenta]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [maquinaId,setMaquinaId]=useState("");
  const [fechaReg,setFechaReg]=useState(today());
  const [items,setItems]=useState([{productoId:"",cantidad:""}]);
  const [mes,setMes]=useState(mesActual());
  const [formEdit,setFormEdit]=useState({fecha:"",maquinaId:"",productoId:"",cantidad:"",ingreso:""});
  // Sugerencia: guarda la última clave "fecha__maqId" para la que se guardó sugerencia
  const [modalSug,setModalSug]=useState(null); // {maqId, maqNombre, grupoKey}
  const [sugTexto,setSugTexto]=useState("");
  const [verSug,setVerSug]=useState(null);
  const maqActivas=data.maquinas.filter(m=>m.activa);

  // Obtener sugerencias de un grupo específico: busca por maquinaId y fecha del grupo
  const getSugsGrupo=(g)=>data.sugerencias.filter(s=>s.maquinaId===g.maquinaId&&s.fecha===g.fecha);

  const addItem=()=>setItems(i=>[...i,{productoId:"",cantidad:""}]);
  const removeItem=idx=>setItems(i=>i.filter((_,j)=>j!==idx));
  const setItem=(idx,f,v)=>setItems(i=>i.map((r,j)=>j===idx?{...r,[f]:v}:r));
  const totalModal=items.reduce((s,it)=>{const p=data.productos.find(p=>p.id===it.productoId);return s+(p&&it.cantidad?(p.precioVenta||(p.costo*(1+p.margen/100)))* +it.cantidad:0);},0);

  const doSave=async()=>{
    if(!maquinaId)return;
    const valid=items.filter(it=>it.productoId&&it.cantidad);
    if(!valid.length)return;
    const maq=data.maquinas.find(m=>m.id===maquinaId);
    for(const it of valid){
      const prod=data.productos.find(p=>p.id===it.productoId);
      const precio=prod?(prod.precioVenta||(prod.costo*(1+prod.margen/100))):0;
      const id=uid();
      await save("ventas",id,{id,fecha:fechaReg,maquinaId,productoId:it.productoId,cantidad:+it.cantidad,ingreso:+(precio* +it.cantidad).toFixed(2)});
    }
    const fechaUsada=fechaReg;
    const maqIdUsado=maquinaId;
    setModal(false);setMaquinaId("");setFechaReg(today());setItems([{productoId:"",cantidad:""}]);
    // Abrir modal de sugerencia con la fecha exacta de la venta
    if(maq)setModalSug({maqId:maqIdUsado,maqNombre:maq.nombre,fecha:fechaUsada,grupoKey:`${fechaUsada}__${maqIdUsado}`});
    setSugTexto("");
  };

  const guardarSug=()=>{
    if(!modalSug||!sugTexto.trim())return;
    const id=uid();
    // Guardar con la MISMA fecha que la venta registrada
    save("sugerencias",id,{id,maquinaId:modalSug.maqId,mensaje:sugTexto.trim(),fecha:modalSug.fecha});
    setModalSug(null);setSugTexto("");
  };

  const abrirSugManual=(g)=>{
    const maq=data.maquinas.find(m=>m.id===g.maquinaId);
    setModalSug({maqId:g.maquinaId,maqNombre:maq?.nombre||"",fecha:g.fecha,grupoKey:`${g.fecha}__${g.maquinaId}`});
    setSugTexto("");
  };

  const abrirEditar=(v)=>{setFormEdit({fecha:v.fecha,maquinaId:v.maquinaId,productoId:v.productoId,cantidad:String(v.cantidad),ingreso:String(v.ingreso)});setEditandoVenta(v);};
  const doGuardarEdicion=async()=>{
    if(!editandoVenta)return;
    save("ventas",editandoVenta.id,{...editandoVenta,fecha:formEdit.fecha,maquinaId:formEdit.maquinaId,productoId:formEdit.productoId,cantidad:+formEdit.cantidad,ingreso:+formEdit.ingreso});
    setEditandoVenta(null);
  };

  const ventasMes=data.ventas.filter(v=>v.fecha?.startsWith(mes));
  const grupos={};
  [...ventasMes].reverse().forEach(v=>{
    const key=`${v.fecha}__${v.maquinaId}`;
    if(!grupos[key])grupos[key]={fecha:v.fecha,maquinaId:v.maquinaId,ventas:[],total:0};
    const prod=data.productos.find(p=>p.id===v.productoId);
    grupos[key].ventas.push({...v,prodNombre:prod?.nombre||v.productoNombre||"—"});
    grupos[key].total+=(v.ingreso||0);
  });
  const totalMes=ventasMes.reduce((s,v)=>s+(v.ingreso||0),0);
  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      <div className="cards">
        <div className="card"><div className="card-label">Total {nombreMes(mes)}</div><div className="card-value amber">{fmt(totalMes)}</div><div className="card-sub">{ventasMes.length} registros</div></div>
        <div className="card"><div className="card-label">Unidades vendidas</div><div className="card-value blue">{ventasMes.reduce((s,v)=>s+(v.cantidad||0),0)}</div><div className="card-sub">Todos los productos</div></div>
      </div>
      <div className="section">
        <div className="section-header"><h3>Ventas — {nombreMes(mes)}</h3>{!soloLectura&&<button className="btn btn-primary btn-sm" onClick={()=>setModal(true)}><Icon name="plus" size={13}/> Registrar</button>}{soloLectura&&<span className="view-only-badge" style={{fontSize:11,padding:"3px 10px"}}><Icon name="lock" size={12}/> Solo visualización</span>}</div>
        <div className="table-wrap"><table>
          <thead><tr><th>Fecha</th><th>Máquina</th><th>Productos vendidos</th><th>Total</th><th>Sugerencia</th></tr></thead>
          <tbody>
            {Object.values(grupos).length===0?<tr><td colSpan={esAdmin?5:4} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin ventas en {nombreMes(mes)}</td></tr>
            :Object.values(grupos).map((g,i)=>{
              const maq=data.maquinas.find(m=>m.id===g.maquinaId);
              return(<tr key={i}>
                <td style={{color:"var(--muted)"}}>{g.fecha}</td>
                <td><strong>{maq?.nombre}</strong><br/><span style={{fontSize:10,color:"var(--muted)"}}>{maq?.ubicacion}</span></td>
                <td>{g.ventas.map((v,j)=>(
                  <div key={j} style={{display:"flex",alignItems:"center",gap:6,marginBottom:3}}>
                    <span className="badge blue">{v.cantidad}</span>
                    <span style={{fontSize:11}}>{v.prodNombre}</span>
                    <span style={{fontSize:11,color:"var(--green)"}}>{fmt(v.ingreso)}</span>
                    {!soloLectura&&<button className="btn btn-secondary btn-sm" style={{padding:"1px 6px",fontSize:10}} onClick={()=>abrirEditar(v)}><Icon name="edit" size={10}/></button>}
                    {esAdmin&&<button className="btn btn-danger btn-sm" style={{padding:"1px 6px",fontSize:10}} onClick={()=>setConfirmDel(v)}><Icon name="trash" size={10}/></button>}
                  </div>
                ))}</td>
                <td style={{color:"var(--green)",fontWeight:700}}>{fmt(g.total)}</td>
                <td>{(()=>{
                  const sugs=getSugsGrupo(g);
                  if(sugs.length>0) return(
                    <button onClick={()=>setVerSug(sugs[0])} style={{display:"inline-flex",alignItems:"center",gap:5,padding:"4px 10px",borderRadius:8,border:"none",cursor:"pointer",fontSize:11,fontWeight:600,background:"rgba(245,158,11,.15)",color:"var(--accent)"}}>
                      💡 Ver sugerencia
                    </button>
                  );
                  if(esAdmin) return <span style={{color:"var(--muted)",fontSize:11}}>—</span>;
                  return(
                    <button onClick={()=>abrirSugManual(g)} style={{display:"inline-flex",alignItems:"center",gap:5,padding:"4px 10px",borderRadius:8,border:"1px dashed var(--muted)",cursor:"pointer",fontSize:11,fontWeight:600,background:"transparent",color:"var(--muted)"}}>
                      💡 Agregar sugerencia
                    </button>
                  );
                })()}</td>
              </tr>);
            })}
          </tbody>
        </table></div>
      </div>
      {modal&&!soloLectura&&<div className="modal-overlay"><div className="modal">
        <h3>Registrar ventas del día</h3>
        <div className="form-row">
          <div className="form-group"><label>Máquina (solo activas)</label>
            <select value={maquinaId} onChange={e=>setMaquinaId(e.target.value)}>
              <option value="">Seleccionar...</option>
              {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Fecha de venta</label><input type="date" value={fechaReg} onChange={e=>setFechaReg(e.target.value)}/></div>
        </div>
        <div className="form-group">
          <label>Productos vendidos</label>
          <div style={{background:"var(--surface2)",borderRadius:9,padding:10,border:"1px solid var(--border)"}}>
            {items.map((it,idx)=>{
              const prod=data.productos.find(p=>p.id===it.productoId);
              const precio=prod?(prod.precioVenta||(prod.costo*(1+prod.margen/100))):0;
              return(<div key={idx}>
                <div className="prod-row">
                  <select value={it.productoId} onChange={e=>setItem(idx,"productoId",e.target.value)}>
                    <option value="">Seleccionar...</option>
                    {data.productos.map(p=><option key={p.id} value={p.id}>{p.nombre} — {fmt(p.precioVenta||(p.costo*(1+p.margen/100)))}</option>)}
                  </select>
                  <input type="number" value={it.cantidad} onChange={e=>setItem(idx,"cantidad",e.target.value)} placeholder="0"/>
                  <button className="btn btn-danger btn-sm" style={{padding:"5px 7px"}} onClick={()=>removeItem(idx)} disabled={items.length===1}>✕</button>
                </div>
                {prod&&it.cantidad&&<div style={{fontSize:11,color:"var(--green)",marginBottom:5,paddingLeft:2}}>Subtotal: {fmt(precio* +it.cantidad)}</div>}
              </div>);
            })}
            <button className="add-prod-btn" onClick={addItem}><Icon name="plus" size={12}/> Agregar producto</button>
          </div>
        </div>
        {totalModal>0&&<div style={{padding:"8px 12px",background:"rgba(16,185,129,.1)",borderRadius:8,fontSize:13,color:"var(--green)",fontWeight:700,marginBottom:3}}>Total: {fmt(totalModal)}</div>}
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="btn btn-primary" onClick={doSave}>Registrar</button></div>
      </div></div>}
      {/* ── Modal nueva sugerencia ── */}
      {modalSug&&<div className="modal-overlay">
        <div style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:16,padding:"24px 22px",width:"90%",maxWidth:440,boxShadow:"0 20px 60px rgba(0,0,0,.5)"}}>
          {/* Header */}
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
            <div style={{width:38,height:38,borderRadius:10,background:"rgba(245,158,11,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>💡</div>
            <div>
              <div style={{fontSize:15,fontWeight:700}}>Agregar sugerencia</div>
              <div style={{fontSize:11,color:"var(--muted)",marginTop:1}}>Máquina: <strong style={{color:"var(--accent)"}}>{modalSug.maqNombre}</strong></div>
            </div>
          </div>
          {/* Textarea */}
          <div className="form-group" style={{marginBottom:16}}>
            <label style={{fontSize:11,fontWeight:600,color:"var(--muted)",letterSpacing:".05em",textTransform:"uppercase",display:"block",marginBottom:6}}>Tu sugerencia o comentario</label>
            <textarea
              autoFocus
              value={sugTexto}
              onChange={e=>setSugTexto(e.target.value)}
              placeholder="Ej: Los clientes piden Doritos, podemos colocar uno nuevo..."
              style={{width:"100%",padding:"10px 13px",background:"var(--surface2)",border:`1px solid ${sugTexto.trim()?"var(--accent)":"var(--border)"}`,borderRadius:9,color:"var(--text)",fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none",minHeight:100,resize:"vertical",transition:"border-color .15s"}}
            />
          </div>
          {/* Actions */}
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={()=>setModalSug(null)} style={{padding:"8px 16px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--muted)",cursor:"pointer",fontSize:13,fontWeight:600}}>
              Omitir
            </button>
            <button onClick={guardarSug} style={{padding:"8px 20px",borderRadius:8,border:"none",background:sugTexto.trim()?"var(--accent)":"var(--border)",color:sugTexto.trim()?"#000":"var(--muted)",cursor:sugTexto.trim()?"pointer":"default",fontSize:13,fontWeight:700,transition:"all .15s"}}>
              Guardar sugerencia
            </button>
          </div>
        </div>
      </div>}

      {/* ── Modal ver sugerencia (admin) ── */}
      {verSug&&<div className="modal-overlay">
        <div style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:16,padding:"24px 22px",width:"90%",maxWidth:440,boxShadow:"0 20px 60px rgba(0,0,0,.5)"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
            <div style={{width:38,height:38,borderRadius:10,background:"rgba(245,158,11,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>💡</div>
            <div>
              <div style={{fontSize:15,fontWeight:700}}>Sugerencia del abastecedor</div>
              <div style={{fontSize:11,color:"var(--muted)",marginTop:1}}>
                <strong style={{color:"var(--accent)"}}>{data.maquinas.find(m=>m.id===verSug.maquinaId)?.nombre}</strong> — {verSug.fecha}
              </div>
            </div>
          </div>
          <div style={{background:"var(--surface2)",borderRadius:10,padding:"14px 16px",fontSize:14,lineHeight:1.7,border:"1px solid var(--border)",color:"var(--text)",marginBottom:16}}>
            {verSug.mensaje}
          </div>
          <div style={{display:"flex",justifyContent:"flex-end"}}>
            <button onClick={()=>setVerSug(null)} style={{padding:"8px 20px",borderRadius:8,border:"none",background:"var(--accent)",color:"#000",cursor:"pointer",fontSize:13,fontWeight:700}}>
              Cerrar
            </button>
          </div>
        </div>
      </div>}

      {editandoVenta&&<div className="modal-overlay"><div className="modal">
        <h3>Editar venta</h3>
        <div className="edit-banner">Editando venta del {editandoVenta.fecha}</div>
        <div className="form-row">
          <div className="form-group"><label>Fecha</label><input type="date" value={formEdit.fecha} onChange={e=>setFormEdit({...formEdit,fecha:e.target.value})}/></div>
          <div className="form-group"><label>Máquina (activas)</label>
            <select value={formEdit.maquinaId} onChange={e=>setFormEdit({...formEdit,maquinaId:e.target.value})}>
              {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group"><label>Producto</label>
          <select value={formEdit.productoId} onChange={e=>setFormEdit({...formEdit,productoId:e.target.value})}>
            {data.productos.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Cantidad</label><input type="number" value={formEdit.cantidad} onChange={e=>setFormEdit({...formEdit,cantidad:e.target.value})}/></div>
          <div className="form-group"><label>Ingreso (S/)</label><input type="number" step="0.01" value={formEdit.ingreso} onChange={e=>setFormEdit({...formEdit,ingreso:e.target.value})}/></div>
        </div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setEditandoVenta(null)}>Cancelar</button><button className="btn btn-primary" onClick={doGuardarEdicion}>Guardar cambios</button></div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto={`¿Eliminar esta venta de ${confirmDel.prodNombre}?`} onConfirm={()=>{del("ventas",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── COBRANZAS con check y comentario ────────────────────────────────────────
function Cobranzas({data,save,del,usuario,esAdmin=false,maqsFiltro=null,sesionUsuario=null}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [form,setForm]=useState({maquinaId:"",monto:"",fecha:today(),sencillo:false,montoSencillo:"",responsable:""});
  const [formEdit,setFormEdit]=useState({fecha:"",maquinaId:"",monto:""});
  const [mes,setMes]=useState(mesActual());
  // Comentario modal
  const [modalCom,setModalCom]=useState(null); // {cobId, maqNombre, fecha}
  const [comTexto,setComTexto]=useState("");
  const [verCom,setVerCom]=useState(null);
  const maqActivas=data.maquinas.filter(m=>m.activa&&(!maqsFiltro||maqsFiltro.includes(m.id)));

  const doSave=async()=>{
    if(!form.maquinaId||!form.monto)return;
    const id=uid();
    setModal(false);setForm({maquinaId:"",monto:"",fecha:today(),sencillo:false,montoSencillo:""});
    await save("cobranzas",id,{id,fecha:form.fecha,maquinaId:form.maquinaId,monto:+form.monto,responsable:sesionUsuario?.nombre||usuario,verificado:false,comentarioId:null,sencillo:form.sencillo?+form.montoSencillo||0:0});
  };
  const toggleVerificado=async(cob)=>save("cobranzas",cob.id,{...cob,verificado:!cob.verificado});
  const abrirEditar=(cob)=>{setFormEdit({fecha:cob.fecha,maquinaId:cob.maquinaId,monto:String(cob.monto)});setEditando(cob);};
  const doGuardarEdicion=async()=>{
    if(!editando)return;
    await save("cobranzas",editando.id,{...editando,fecha:formEdit.fecha,maquinaId:formEdit.maquinaId,monto:+formEdit.monto});
    setEditando(null);
  };
  const abrirModalCom=(cob,maqNombre)=>{
    const comExistente=data.sugerencias.find(s=>s.cobId===cob.id);
    setComTexto(comExistente?.mensaje||"");
    setModalCom({cobId:cob.id,maqNombre,fecha:cob.fecha,existente:comExistente||null});
  };
  const guardarCom=async()=>{
    if(!modalCom||!comTexto.trim())return;
    if(modalCom.existente){
      await save("sugerencias",modalCom.existente.id,{...modalCom.existente,mensaje:comTexto.trim()});
    } else {
      const id=uid();
      await save("sugerencias",id,{id,cobId:modalCom.cobId,maquinaId:null,mensaje:comTexto.trim(),fecha:modalCom.fecha,tipo:"cobranza"});
    }
    setModalCom(null);setComTexto("");
  };
  const getComCob=(cobId)=>data.sugerencias.find(s=>s.cobId===cobId);

  const cobranzasMes=data.cobranzas.filter(c=>c.fecha?.startsWith(mes));
  const totalMes=cobranzasMes.reduce((s,c)=>s+(c.monto||0),0);
  const totalVerificado=cobranzasMes.filter(c=>c.verificado).reduce((s,c)=>s+(c.monto||0),0);
  const totalSencillo=cobranzasMes.reduce((s,c)=>s+(c.sencillo||0),0);
  // Control del efectivo: lo que debía haber en la máquina (ventas en efectivo de Atento desde el recojo anterior) frente a lo recogido
  const esperadoDe=(cob)=>{
    const previas=data.cobranzas.filter(c=>c.maquinaId===cob.maquinaId&&c.id!==cob.id&&c.fecha<cob.fecha).map(c=>c.fecha).sort();
    if(!previas.length)return null;
    const ant=previas[previas.length-1];
    const filasM=(data.ventasAtento||[]).filter(v=>v.maquinaId===cob.maquinaId);
    if(!filasM.length)return null;
    return filasM.filter(v=>v.fecha>ant&&v.fecha<=cob.fecha).reduce((a,v)=>a+(+v.ingresoEfectivo||0),0);
  };
  const difs=esAdmin?cobranzasMes.map(c=>{const e=esperadoDe(c);return e==null?null:{c,e,d:Math.round(((+c.monto||0)-e)*100)/100};}).filter(Boolean):[];
  const faltante=difs.filter(x=>x.d<-2).reduce((a,x)=>a+x.d,0);

  const BtnCom=({cob,maqNombre})=>{
    const com=getComCob(cob.id);
    return com
      ?<button onClick={()=>setVerCom(com)} style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 8px",borderRadius:7,border:"none",cursor:"pointer",fontSize:10,fontWeight:600,background:"rgba(245,158,11,.15)",color:"var(--accent)"}}>💬 Ver</button>
      :<button onClick={()=>abrirModalCom(cob,maqNombre)} style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 8px",borderRadius:7,border:"1px dashed var(--muted)",cursor:"pointer",fontSize:10,fontWeight:600,background:"transparent",color:"var(--muted)"}}>💬 Comentar</button>;
  };

  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      <div className="cards">
        <div className="card"><div className="card-label">Total {nombreMes(mes)}</div><div className="card-value green">{fmt(totalMes)}</div><div className="card-sub">{cobranzasMes.length} registros</div></div>
        <div className="card"><div className="card-label">Verificado</div><div className="card-value green">{fmt(totalVerificado)}</div><div className="card-sub">{cobranzasMes.filter(c=>c.verificado).length} confirmados</div></div>
        <div className="card"><div className="card-label">Pendiente</div><div className="card-value amber">{fmt(totalMes-totalVerificado)}</div><div className="card-sub">{cobranzasMes.filter(c=>!c.verificado).length} por verificar</div></div>
        {esAdmin&&difs.length>0&&<div className="card"><div className="card-label">Diferencia vs lo esperado</div><div className="card-value" style={{color:faltante<-0.5?"var(--red)":"var(--green)"}}>{faltante<-0.5?fmt(faltante):"Sin faltantes"}</div><div className="card-sub">{difs.filter(x=>x.d<-2).length} recojo(s) con faltante de {difs.length} comparados</div></div>}
        {esAdmin&&<div className="card"><div className="card-label">Sencillo entregado</div><div className="card-value blue">{fmt(totalSencillo)}</div><div className="card-sub">{cobranzasMes.filter(c=>c.sencillo>0).length} con sencillo</div></div>}
      </div>
      <div className="section">
        <div className="section-header"><h3>Cobranza — {nombreMes(mes)}</h3><button className="btn btn-primary btn-sm" onClick={()=>setModal(true)}><Icon name="plus" size={13}/> Registrar</button></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Fecha</th><th>Máquina</th><th>Ubicación</th><th>Monto cobrado</th>{esAdmin&&<th title="Ventas en efectivo de Atento desde el recojo anterior">Esperado</th>}{esAdmin&&<th>Diferencia</th>}{esAdmin&&<th>Sencillo</th>}<th>Responsable</th><th>Estado</th><th>Comentario</th><th>Acciones</th></tr></thead>
          <tbody>
            {cobranzasMes.length===0?<tr><td colSpan={esAdmin?11:8} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin cobranzas en {nombreMes(mes)}</td></tr>
            :[...cobranzasMes].reverse().map(cob=>{
              const maq=data.maquinas.find(m=>m.id===cob.maquinaId);
              const verificado=!!cob.verificado;
              return(<tr key={cob.id}>
                <td style={{color:"var(--muted)"}}>{cob.fecha}</td>
                <td><strong>{maq?.nombre}</strong></td>
                <td style={{color:"var(--muted)",fontSize:11}}>{maq?.ubicacion}</td>
                <td style={{color:"var(--green)",fontWeight:700}}>{fmt(cob.monto)}</td>
                {esAdmin&&(()=>{const e=esperadoDe(cob);const d=e==null?null:Math.round(((+cob.monto||0)-e)*100)/100;return <><td style={{color:"var(--muted)"}}>{e==null?"—":fmt(e)}</td><td style={{fontWeight:700,color:d==null?"var(--muted)":d<-2?"var(--red)":d>2?"var(--amber)":"var(--green)"}}>{d==null?"—":d<-2?"Falta "+fmt(-d):d>2?"Sobra "+fmt(d):"✓ Cuadra"}</td></>;})()}
                {esAdmin&&<td>{cob.sencillo>0
                  ?<span style={{display:"inline-flex",alignItems:"center",gap:4,padding:"2px 8px",borderRadius:20,fontSize:10,fontWeight:700,background:"rgba(59,130,246,.15)",color:"var(--accent2)"}}>💵 {fmt(cob.sencillo)}</span>
                  :<span style={{color:"var(--muted)",fontSize:11}}>—</span>
                }</td>}
                <td style={{color:"var(--muted)"}}>{cob.responsable}</td>
                <td>
                  {esAdmin
                    ?<button
                        onClick={()=>toggleVerificado(cob)}
                        style={{display:"inline-flex",alignItems:"center",gap:5,padding:"4px 10px",borderRadius:20,border:"none",cursor:"pointer",fontSize:10,fontWeight:700,userSelect:"none",transition:"all .2s",background:verificado?"rgba(16,185,129,.15)":"rgba(245,158,11,.15)",color:verificado?"var(--green)":"var(--accent)"}}>
                        {verificado?"✅ Correcto":"⏳ Pendiente"}
                      </button>
                    :<span style={{...{display:"inline-flex",alignItems:"center",gap:5,padding:"4px 10px",borderRadius:20,fontSize:10,fontWeight:700},background:verificado?"rgba(16,185,129,.15)":"rgba(245,158,11,.15)",color:verificado?"var(--green)":"var(--accent)"}}>
                        {verificado?"✅ Correcto":"⏳ Pendiente"}
                      </span>
                  }
                </td>
                <td><BtnCom cob={cob} maqNombre={maq?.nombre||""}/></td>
                <td><div style={{display:"flex",gap:5}}>
                  <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(cob)}><Icon name="edit" size={12}/></button>
                  {esAdmin&&<button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(cob)}><Icon name="trash" size={12}/></button>}
                </div></td>
              </tr>);
            })}
          </tbody>
        </table></div>
      </div>

      {/* Modal registrar */}
      {modal&&<div className="modal-overlay"><div className="modal">
        <h3>Registrar dinero recogido</h3>
        <div className="form-row">
          <div className="form-group"><label>Máquina (solo activas)</label>
            <select value={form.maquinaId} onChange={e=>setForm({...form,maquinaId:e.target.value})}>
              <option value="">Seleccionar...</option>
              {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Fecha de cobranza</label><input type="date" value={form.fecha} onChange={e=>setForm({...form,fecha:e.target.value})}/></div>
        </div>
        <div className="form-group"><label>Monto recogido (S/)</label><input type="number" step="0.01" value={form.monto} onChange={e=>setForm({...form,monto:e.target.value})}/></div>
        {/* Sencillo: solo administrador. El abastecedor lo registra en «Control de sencillo» */}
        {esAdmin&&<div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:9,padding:"12px 14px",marginBottom:12}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:form.sencillo?10:0}}>
            <div>
              <div style={{fontSize:13,fontWeight:600}}>💵 ¿Se entrega sencillo/cambio?</div>
              <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>Dinero que se da al abastecedor para el cambio de las máquinas</div>
            </div>
            <div onClick={()=>setForm({...form,sencillo:!form.sencillo,montoSencillo:""})}
              style={{width:44,height:24,borderRadius:20,background:form.sencillo?"var(--accent)":"var(--border)",cursor:"pointer",position:"relative",transition:"background .2s",flexShrink:0}}>
              <div style={{width:18,height:18,borderRadius:"50%",background:"#fff",position:"absolute",top:3,left:form.sencillo?23:3,transition:"left .2s",boxShadow:"0 1px 3px rgba(0,0,0,.3)"}}/>
            </div>
          </div>
          {form.sencillo&&<div className="form-group" style={{marginBottom:0,marginTop:8}}>
            <label>Monto de sencillo entregado (S/)</label>
            <input autoFocus type="number" step="0.50" value={form.montoSencillo} onChange={e=>setForm({...form,montoSencillo:e.target.value})} placeholder="Ej: 20.00"/>
          </div>}
        </div>}
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="btn btn-primary" onClick={doSave}>Registrar</button></div>
      </div></div>}

      {/* Modal editar */}
      {editando&&<div className="modal-overlay"><div className="modal">
        <h3>Editar cobranza</h3>
        <div className="edit-banner">Editando cobranza del {editando.fecha}</div>
        <div className="form-row">
          <div className="form-group"><label>Fecha</label><input type="date" value={formEdit.fecha} onChange={e=>setFormEdit({...formEdit,fecha:e.target.value})}/></div>
          <div className="form-group"><label>Máquina (activas)</label>
            <select value={formEdit.maquinaId} onChange={e=>setFormEdit({...formEdit,maquinaId:e.target.value})}>
              {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group"><label>Monto (S/)</label><input type="number" step="0.01" value={formEdit.monto} onChange={e=>setFormEdit({...formEdit,monto:e.target.value})}/></div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setEditando(null)}>Cancelar</button><button className="btn btn-primary" onClick={doGuardarEdicion}>Guardar cambios</button></div>
      </div></div>}

      {/* Modal comentario */}
      {modalCom&&<div className="modal-overlay">
        <div style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:16,padding:"24px 22px",width:"90%",maxWidth:440,boxShadow:"0 20px 60px rgba(0,0,0,.5)"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
            <div style={{width:38,height:38,borderRadius:10,background:"rgba(59,130,246,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>💬</div>
            <div>
              <div style={{fontSize:15,fontWeight:700}}>Comentario de cobranza</div>
              <div style={{fontSize:11,color:"var(--muted)",marginTop:1}}>Máquina: <strong style={{color:"var(--accent)"}}>{modalCom.maqNombre}</strong> — {modalCom.fecha}</div>
            </div>
          </div>
          <div className="form-group" style={{marginBottom:16}}>
            <label style={{fontSize:11,fontWeight:600,color:"var(--muted)",letterSpacing:".05em",textTransform:"uppercase",display:"block",marginBottom:6}}>Nota sobre este dinero</label>
            <textarea autoFocus value={comTexto} onChange={e=>setComTexto(e.target.value)}
              placeholder="Ej: Se usaron S/20 para pagar pasaje, entrego S/80 de S/100..."
              style={{width:"100%",padding:"10px 13px",background:"var(--surface2)",border:`1px solid ${comTexto.trim()?"var(--accent2)":"var(--border)"}`,borderRadius:9,color:"var(--text)",fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none",minHeight:90,resize:"vertical",transition:"border-color .15s"}}/>
          </div>
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={()=>setModalCom(null)} style={{padding:"8px 16px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--muted)",cursor:"pointer",fontSize:13,fontWeight:600}}>Cancelar</button>
            <button onClick={guardarCom} style={{padding:"8px 20px",borderRadius:8,border:"none",background:comTexto.trim()?"var(--accent2)":"var(--border)",color:comTexto.trim()?"#fff":"var(--muted)",cursor:comTexto.trim()?"pointer":"default",fontSize:13,fontWeight:700,transition:"all .15s"}}>
              {modalCom.existente?"Actualizar":"Guardar comentario"}
            </button>
          </div>
        </div>
      </div>}

      {/* Modal ver comentario */}
      {verCom&&<div className="modal-overlay">
        <div style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:16,padding:"24px 22px",width:"90%",maxWidth:440,boxShadow:"0 20px 60px rgba(0,0,0,.5)"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
            <div style={{width:38,height:38,borderRadius:10,background:"rgba(59,130,246,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>💬</div>
            <div><div style={{fontSize:15,fontWeight:700}}>Comentario de cobranza</div><div style={{fontSize:11,color:"var(--muted)",marginTop:1}}>{verCom.fecha}</div></div>
          </div>
          <div style={{background:"var(--surface2)",borderRadius:10,padding:"14px 16px",fontSize:14,lineHeight:1.7,border:"1px solid var(--border)",color:"var(--text)",marginBottom:16}}>{verCom.mensaje}</div>
          <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
            <button onClick={()=>{setVerCom(null);setModalCom({cobId:verCom.cobId,maqNombre:"",fecha:verCom.fecha,existente:verCom});setComTexto(verCom.mensaje);}} style={{padding:"8px 14px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--text)",cursor:"pointer",fontSize:13,fontWeight:600}}>Editar</button>
            <button onClick={()=>setVerCom(null)} style={{padding:"8px 20px",borderRadius:8,border:"none",background:"var(--accent2)",color:"#fff",cursor:"pointer",fontSize:13,fontWeight:700}}>Cerrar</button>
          </div>
        </div>
      </div>}

      {confirmDel&&<ConfirmDelete texto={`¿Eliminar la cobranza del ${confirmDel.fecha} de ${fmt(confirmDel.monto)}?`} onConfirm={()=>{del("cobranzas",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── HORARIO ─────────────────────────────────────────────────────────────────────
const DIAS=["lunes","martes","miercoles","jueves","viernes","sabado","domingo"];
const DL={lunes:"Lun",martes:"Mar",miercoles:"Mié",jueves:"Jue",viernes:"Vie",sabado:"Sáb",domingo:"Dom"};

// Estructura del horario en Firebase:
// horario/{dia} = { asignaciones: { usuarioId: { maquinas:[maqId,...], comentario:"" } }, mensajeGeneral:"" }

function HorarioAdmin({data,save}){
  const [verMapa,setVerMapa]=useState(false);
  const [modalUsuario,setModalUsuario]=useState(null); // {usuarioId, dia}
  const [selMaqs,setSelMaqs]=useState([]);
  const [comentario,setComentario]=useState("");
  const [msgModal,setMsgModal]=useState(null); // {dia} para mensaje general
  const [msgTexto,setMsgTexto]=useState("");

  const usuariosActivos=(data.usuarios||[]).filter(u=>u.activo!==false&&u.rol!=="admin");
  const h=data.horario||{};

  // Obtener máquinas asignadas a un usuario en un día
  const getMaqsUsuario=(dia,uid)=>h[dia]?.asignaciones?.[uid]?.maquinas||[];
  const getComUsuario=(dia,uid)=>h[dia]?.asignaciones?.[uid]?.comentario||"";
  const getMsgGeneral=(dia)=>h[dia]?.mensajeGeneral||"";

  // Contar máquinas asignadas a cualquier usuario en un día
  const getMaqsTotales=(dia)=>{
    const asig=h[dia]?.asignaciones||{};
    const todas=new Set();
    Object.values(asig).forEach(a=>(a.maquinas||[]).forEach(m=>todas.add(m)));
    return [...todas];
  };

  const abrirAsignacion=(uid,dia)=>{
    setSelMaqs(getMaqsUsuario(dia,uid));
    setComentario(getComUsuario(dia,uid));
    setModalUsuario({uid,dia});
  };

  const guardarAsignacion=async()=>{
    if(!modalUsuario)return;
    const{uid,dia}=modalUsuario;
    const diaActual=h[dia]||{asignaciones:{},mensajeGeneral:""};
    const nuevasAsig={...diaActual.asignaciones,[uid]:{maquinas:selMaqs,comentario}};
    await save("horario",dia,{...diaActual,asignaciones:nuevasAsig});
    setModalUsuario(null);setSelMaqs([]);setComentario("");
  };

  const guardarMsg=async()=>{
    if(!msgModal)return;
    const{dia}=msgModal;
    const diaActual=h[dia]||{asignaciones:{},mensajeGeneral:""};
    await save("horario",dia,{...diaActual,mensajeGeneral:msgTexto});
    setMsgModal(null);setMsgTexto("");
  };

  const togMaq=(id)=>setSelMaqs(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);

  const ROL_COLOR={abastecedor:"rgba(59,130,246,.1)",almacenero:"rgba(16,185,129,.1)"};
  const ROL_BORDER={abastecedor:"rgba(59,130,246,.3)",almacenero:"rgba(16,185,129,.3)"};
  const ROL_TEXT={abastecedor:"var(--accent2)",almacenero:"var(--green)"};

  return(
    <div>
      {/* Info */}
      <div style={{background:"rgba(59,130,246,.06)",border:"1px solid rgba(59,130,246,.2)",borderRadius:10,padding:"11px 14px",fontSize:12,marginBottom:16,color:"var(--muted)",display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}>
        <div><strong style={{color:"var(--accent2)"}}>📅 Horario semanal</strong> — Asigna las máquinas que debe visitar cada usuario por día. Cada usuario solo verá sus máquinas asignadas al iniciar sesión.</div>
        <button className="btn btn-secondary btn-sm" onClick={()=>setVerMapa(v=>!v)}>{verMapa?"🗺️ Ocultar mapa":"🗺️ Ver mapa"}</button>
      </div>
      {verMapa&&<div style={{marginBottom:16}}><MapaMaquinas data={data} save={save}/></div>}

      {/* Grid: filas=usuarios, columnas=días */}
      {usuariosActivos.length===0
        ?<div className="section"><div style={{padding:24,textAlign:"center",color:"var(--muted)"}}>Sin usuarios activos. Crea usuarios en Gestión de usuarios primero.</div></div>
        :<div className="section">
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",minWidth:600}}>
              <thead>
                <tr style={{background:"var(--surface2)"}}>
                  <th style={{padding:"10px 14px",fontSize:11,fontWeight:700,color:"var(--muted)",textAlign:"left",borderBottom:"1px solid var(--border)",minWidth:130}}>Usuario</th>
                  {DIAS.map(dia=>(
                    <th key={dia} style={{padding:"8px 6px",fontSize:11,fontWeight:700,color:"var(--muted)",textAlign:"center",borderBottom:"1px solid var(--border)",minWidth:90}}>
                      <div>{DL[dia]}</div>
                      {getMsgGeneral(dia)&&<div style={{fontSize:8,color:"var(--accent)",fontWeight:400,marginTop:2}}>📢 msg</div>}
                      <button onClick={()=>{setMsgTexto(getMsgGeneral(dia));setMsgModal({dia});}}
                        style={{fontSize:8,background:"none",border:"none",color:"var(--muted)",cursor:"pointer",padding:"1px 4px",borderRadius:4,marginTop:2}}>✏️ msg</button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {usuariosActivos.map(u=>(
                  <tr key={u.id} style={{borderBottom:"1px solid var(--border)"}}>
                    <td style={{padding:"10px 14px"}}>
                      <div style={{fontWeight:700,fontSize:13}}>{u.nombre}</div>
                      <div style={{fontSize:10,color:"var(--muted)",marginTop:2}}>{u.rol} · DNI {u.dni}</div>
                    </td>
                    {DIAS.map(dia=>{
                      const maqs=getMaqsUsuario(dia,u.id);
                      const com=getComUsuario(dia,u.id);
                      return(
                        <td key={dia} style={{padding:"6px",textAlign:"center",verticalAlign:"top"}}>
                          <div onClick={()=>abrirAsignacion(u.id,dia)}
                            style={{minHeight:36,padding:"5px 6px",borderRadius:8,cursor:"pointer",border:`1px dashed ${maqs.length>0?ROL_BORDER[u.rol]||"rgba(245,158,11,.3)":"var(--border)"}`,background:maqs.length>0?ROL_COLOR[u.rol]||"rgba(245,158,11,.08)":"transparent",transition:"all .15s"}}
                            onMouseEnter={e=>e.currentTarget.style.borderColor="var(--accent)"}
                            onMouseLeave={e=>e.currentTarget.style.borderColor=maqs.length>0?ROL_BORDER[u.rol]||"rgba(245,158,11,.3)":"var(--border)"}>
                            {maqs.length===0
                              ?<div style={{fontSize:9,color:"var(--muted)"}}>+ Asignar</div>
                              :<div>
                                {maqs.map(mid=>{
                                  const m=data.maquinas.find(x=>x.id===mid);
                                  return<div key={mid} style={{fontSize:9,fontWeight:600,color:ROL_TEXT[u.rol]||"var(--accent)",marginBottom:2}}>📍 {m?.nombre||mid}</div>;
                                })}
                                {com&&<div style={{fontSize:8,color:"var(--muted)",fontStyle:"italic",marginTop:2,borderTop:"1px solid var(--border)",paddingTop:2}}>💬 {com.slice(0,30)}{com.length>30?"...":""}</div>}
                              </div>
                            }
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      }

      {/* Modal asignar máquinas a usuario en un día */}
      {modalUsuario&&(()=>{
        const u=(data.usuarios||[]).find(x=>x.id===modalUsuario.uid);
        return(
          <div className="modal-overlay"><div className="modal" style={{maxWidth:500}}>
            <ModalHeader titulo={`Asignar máquinas — ${DL[modalUsuario.dia]}`} subtitulo={`👤 ${u?.nombre||""} · ${u?.rol||""}`} onClose={()=>{setModalUsuario(null);setSelMaqs([]);setComentario("");}}/>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",textTransform:"uppercase",marginBottom:8}}>Máquinas para este día</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:8}}>
                {[...data.maquinas].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(m=>{
                  const sel=selMaqs.includes(m.id);
                  return(
                    <div key={m.id} onClick={()=>togMaq(m.id)}
                      style={{padding:"8px 10px",borderRadius:9,cursor:"pointer",border:`2px solid ${sel?"var(--accent)":"var(--border)"}`,background:sel?"rgba(245,158,11,.1)":"var(--surface2)",transition:"all .15s"}}>
                      <div style={{display:"flex",alignItems:"center",gap:6}}>
                        <div style={{width:16,height:16,borderRadius:4,border:`2px solid ${sel?"var(--accent)":"var(--border)"}`,background:sel?"var(--accent)":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                          {sel&&<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>}
                        </div>
                        <div style={{fontSize:11,fontWeight:600,color:sel?"var(--text)":"var(--muted)"}}>{m.nombre}</div>
                      </div>
                      {m.ubicacion&&<div style={{fontSize:9,color:"var(--muted)",marginTop:3,paddingLeft:22}}>{m.ubicacion}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
            {selMaqs.length>0&&<div style={{marginBottom:4,fontSize:11,color:"var(--accent)",fontWeight:600}}>✅ {selMaqs.length} máquina(s) seleccionadas</div>}
            <div className="form-group">
              <label>Instrucción o comentario para este día (opcional)</label>
              <textarea value={comentario} onChange={e=>setComentario(e.target.value)}
                placeholder="Ej: Llevar productos adicionales, coordinar con encargado..."
                style={{width:"100%",padding:"9px 12px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:13,outline:"none",fontFamily:"DM Sans,sans-serif",minHeight:80,resize:"vertical"}}/>
            </div>
            <div style={{display:"flex",gap:8,justifyContent:"space-between",alignItems:"center"}}>
              {selMaqs.length>0&&<button onClick={()=>setSelMaqs([])} style={{fontSize:11,color:"var(--red)",background:"none",border:"none",cursor:"pointer",padding:0}}>✕ Limpiar selección</button>}
              <div className="modal-actions" style={{margin:0}}>
                <button className="btn btn-secondary" onClick={()=>{setModalUsuario(null);setSelMaqs([]);setComentario("");}}>Cancelar</button>
                <button className="btn btn-primary" onClick={guardarAsignacion}>Guardar asignación</button>
              </div>
            </div>
          </div></div>
        );
      })()}

      {/* Modal mensaje general del día */}
      {msgModal&&<div className="modal-overlay"><div className="modal" style={{maxWidth:420}}>
        <ModalHeader titulo={`Mensaje general — ${DL[msgModal.dia]}`} subtitulo="Visible para todos los usuarios ese día" onClose={()=>setMsgModal(null)}/>
        <div className="form-group">
          <label>Mensaje para todos los usuarios</label>
          <textarea autoFocus value={msgTexto} onChange={e=>setMsgTexto(e.target.value)}
            placeholder="Ej: Hoy hay reunión a las 6pm, llevar uniforme..."
            style={{width:"100%",padding:"9px 12px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:13,outline:"none",fontFamily:"DM Sans,sans-serif",minHeight:90,resize:"vertical"}}/>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>setMsgModal(null)}>Cancelar</button>
          <button className="btn btn-primary" onClick={guardarMsg}>Guardar mensaje</button>
        </div>
      </div></div>}
    </div>
  );
}

// MÓDULOS RESTAURADOS DEL BACKUP
// ═══════════════════════════════════════════════════════════════════════════════

const ESTADOS_TICKET=["Abierto","En proceso","Resuelto"];
const MOTIVOS_DEV=["Producto vencido","Producto dañado","Error de carga","Sobrante","Otro"];
const COLOR_ESTADO={"Abierto":"red","En proceso":"amber","Resuelto":"green"};
const TIPOS_FALLA=["Dispensador trabado","Pantalla no funciona","No acepta monedas","No da cambio","Producto atascado","Falla eléctrica","Puerta no cierra","Falta de monedas de cambio","Otro"];
const MONEDAS=[0.10,0.20,0.50,1.00,2.00,5.00];
const ROLES_PERSONAL=["Abastecedor","Almacenero","Supervisor","Administrador","Otro"];
const TURNOS=["Tiempo completo","Medio tiempo","Por horas","Por días"];

function MiHorario({data,save,puedeComentarMaq=false,sesionUsuario=null}){
  const de=["domingo","lunes","martes","miercoles","jueves","viernes","sabado"];
  const da=de[new Date().getDay()];
  const h=data.horario||{};
  const [comModal,setComModal]=useState(null);
  const [comTexto,setComTexto]=useState("");

  const getMisMaqs=()=>{
    if(!sesionUsuario)return h[da]?.maquinas||[];
    const asig=h[da]?.asignaciones?.[sesionUsuario.id];
    if(asig?.maquinas?.length>0)return asig.maquinas;
    const old_maqs=h[da]?.maquinas||[];
    const old_coms=h[da]?.comentarios||{};
    return old_maqs.filter(mid=>{const uid2=old_coms[mid+"-usuario"];return !uid2||uid2===sesionUsuario.id;});
  };
  const misMaqs=getMisMaqs();
  const miComentario=sesionUsuario?h[da]?.asignaciones?.[sesionUsuario.id]?.comentario||"":"";
  const msgGeneral=h[da]?.mensajeGeneral||"";
  const DIAS_SEMANA=[{key:"lunes",lbl:"Lunes"},{key:"martes",lbl:"Martes"},{key:"miercoles",lbl:"Miércoles"},{key:"jueves",lbl:"Jueves"},{key:"viernes",lbl:"Viernes"},{key:"sabado",lbl:"Sábado"},{key:"domingo",lbl:"Domingo"}];
  const diaLabel=DIAS_SEMANA.find(d=>d.key===da)?.lbl||da;

  const guardarCom=async()=>{
    if(!comModal||!comTexto.trim())return;
    const{maqId}=comModal;
    const id=uid();
    save("sugerencias",id,{id,maquinaId:maqId,mensaje:comTexto.trim(),fecha:today(),usuarioId:sesionUsuario?.id,usuarioNombre:sesionUsuario?.nombre});
    setComModal(null);setComTexto("");
  };

  return(
    <div>
      {/* Header */}
      <div style={{background:"linear-gradient(135deg,#111827,#1a2235)",borderRadius:12,padding:"16px 20px",marginBottom:16,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
        <div>
          <div style={{fontSize:11,color:"#64748b",textTransform:"uppercase",letterSpacing:".08em",marginBottom:4}}>Hoy es</div>
          <div style={{fontSize:20,fontWeight:800,color:"#f1f5f9"}}>{diaLabel}</div>
          {sesionUsuario&&<div style={{fontSize:12,color:"#94a3b8",marginTop:2}}>👤 {sesionUsuario.nombre}</div>}
        </div>
        <div style={{textAlign:"right"}}>
          <div style={{fontSize:11,color:"#64748b",marginBottom:2}}>Máquinas hoy</div>
          <div style={{fontSize:28,fontWeight:800,color:misMaqs.length>0?"var(--accent)":"#475569"}}>{misMaqs.length}</div>
        </div>
      </div>

      {msgGeneral&&<div style={{background:"rgba(245,158,11,.1)",border:"1px solid rgba(245,158,11,.3)",borderRadius:10,padding:"10px 14px",marginBottom:14,display:"flex",gap:10}}>
        <span style={{fontSize:18,flexShrink:0}}>📢</span>
        <div><div style={{fontSize:11,fontWeight:700,color:"var(--accent)",marginBottom:2}}>Mensaje del admin</div><div style={{fontSize:13}}>{msgGeneral}</div></div>
      </div>}

      {miComentario&&<div style={{background:"rgba(59,130,246,.08)",border:"1px solid rgba(59,130,246,.2)",borderRadius:10,padding:"10px 14px",marginBottom:14,display:"flex",gap:10}}>
        <span style={{fontSize:18,flexShrink:0}}>💬</span>
        <div><div style={{fontSize:11,fontWeight:700,color:"var(--accent2)",marginBottom:2}}>Instrucción para hoy</div><div style={{fontSize:13}}>{miComentario}</div></div>
      </div>}

      {misMaqs.length===0
        ?<div className="section"><div style={{padding:32,textAlign:"center"}}>
            <div style={{fontSize:40,marginBottom:12}}>🎉</div>
            <div style={{fontSize:15,fontWeight:700,marginBottom:6}}>¡Día libre!</div>
            <div style={{fontSize:13,color:"var(--muted)"}}>No tienes máquinas asignadas para {diaLabel}.</div>
          </div></div>
        :<div>
          <div style={{fontSize:12,fontWeight:700,color:"var(--muted)",textTransform:"uppercase",letterSpacing:".06em",marginBottom:10}}>Mis máquinas de hoy</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(250px,1fr))",gap:12}}>
            {misMaqs.map(maqId=>{
              const m=data.maquinas.find(x=>x.id===maqId);
              return(
                <div key={maqId} className="section" style={{marginBottom:0}}>
                  <div style={{padding:"14px 16px"}}>
                    <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:puedeComentarMaq?10:0}}>
                      <div>
                        <div style={{fontWeight:700,fontSize:15}}>{m?.nombre||maqId}</div>
                        {m?.ubicacion&&<div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>📍 {m.ubicacion}</div>}
                      </div>
                      <span style={{fontSize:10,fontWeight:700,padding:"3px 9px",borderRadius:20,background:m?.activa?"rgba(16,185,129,.15)":"rgba(239,68,68,.15)",color:m?.activa?"var(--green)":"var(--red)",flexShrink:0}}>{m?.activa?"Trabajando":"Parada"}</span>
                    </div>
                    {puedeComentarMaq&&<button onClick={()=>{setComModal({dia:da,maqId});setComTexto("");}}
                      style={{display:"flex",alignItems:"center",gap:6,padding:"6px 12px",borderRadius:8,border:"1px dashed var(--border)",background:"transparent",color:"var(--muted)",cursor:"pointer",fontSize:11,fontWeight:600,width:"100%",justifyContent:"center"}}>
                      💡 Agregar sugerencia
                    </button>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      }

      {/* Semana completa */}
      <div className="section" style={{marginTop:16}}>
        <div className="section-header"><h3>Mi semana</h3></div>
        <div style={{padding:"10px 16px"}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:6}}>
            {DIAS_SEMANA.map(({key,lbl})=>{
              const asig=h[key]?.asignaciones?.[sesionUsuario?.id];
              const maqs=asig?.maquinas||(sesionUsuario?[]:h[key]?.maquinas||[]);
              const esHoy=key===da;
              return(
                <div key={key} style={{borderRadius:9,padding:"8px 6px",background:esHoy?"rgba(245,158,11,.1)":"var(--surface2)",border:`1px solid ${esHoy?"var(--accent)":"var(--border)"}`,textAlign:"center"}}>
                  <div style={{fontSize:10,fontWeight:700,color:esHoy?"var(--accent)":"var(--muted)",marginBottom:5}}>{lbl.slice(0,3).toUpperCase()}</div>
                  {maqs.length===0?<div style={{fontSize:9,color:"var(--muted)"}}>Libre</div>
                    :maqs.map(mid=>{const m=data.maquinas.find(x=>x.id===mid);return<div key={mid} style={{fontSize:8,fontWeight:600,color:esHoy?"var(--accent)":"var(--text)",marginBottom:2}}>📍{m?.nombre||mid}</div>;})}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {comModal&&<div className="modal-overlay"><div className="modal" style={{maxWidth:420}}>
        <ModalHeader titulo="Agregar sugerencia" subtitulo={data.maquinas.find(m=>m.id===comModal.maqId)?.nombre} onClose={()=>setComModal(null)}/>
        <div className="form-group"><label>Tu sugerencia</label>
          <textarea autoFocus value={comTexto} onChange={e=>setComTexto(e.target.value)} placeholder="Ej: Falta producto X, revisar dispensador..."
            style={{width:"100%",padding:"9px 12px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:13,outline:"none",fontFamily:"DM Sans,sans-serif",minHeight:100,resize:"vertical"}}/>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>setComModal(null)}>Cancelar</button>
          <button className="btn btn-primary" onClick={guardarCom} disabled={!comTexto.trim()}>Guardar</button>
        </div>
      </div></div>}
    </div>
  );
}
function Sugerencias({data,save,del,soloLectura=false}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const EF={maquinaId:"",mensaje:"",fecha:today()};
  const [form,setForm]=useState(EF);
  const maqActivas=data.maquinas.filter(m=>m.activa);
  const doSave=()=>{
    if(!form.mensaje)return;
    if(editando)save("sugerencias",editando.id,{...editando,...form,maquinaId:form.maquinaId||null});
    else{const id=uid();save("sugerencias",id,{id,...form,maquinaId:form.maquinaId||null});}
    setModal(false);setForm(EF);setEditando(null);
  };
  const abrirEditar=(s)=>{setForm({maquinaId:s.maquinaId||"",mensaje:s.mensaje,fecha:s.fecha});setEditando(s);setModal(true);};
  return(
    <div>
      <div className="section">
        <div className="section-header">
          <h3>Sugerencias</h3>
          {!soloLectura&&<button className="btn btn-primary btn-sm" onClick={()=>{setForm(EF);setEditando(null);setModal(true);}}><Icon name="plus" size={13}/> Nueva sugerencia</button>}
        </div>
        {soloLectura&&<div className="view-only-badge" style={{margin:"12px 16px 0"}}><Icon name="lock" size={13}/> Solo visualización</div>}
        <div className="table-wrap"><table>
          <thead><tr><th>Fecha</th><th>Máquina</th><th>Mensaje / Sugerencia</th>{!soloLectura&&<th>Acciones</th>}</tr></thead>
          <tbody>
            {data.sugerencias.length===0?<tr><td colSpan={soloLectura?3:4} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin sugerencias registradas</td></tr>
            :[...data.sugerencias].reverse().map(s=>{
              const maq=data.maquinas.find(m=>m.id===s.maquinaId);
              return(<tr key={s.id}>
                <td style={{color:"var(--muted)",whiteSpace:"nowrap"}}>{s.fecha}</td>
                <td><span className="badge blue">{maq?maq.nombre:"General"}</span></td>
                <td style={{fontSize:13}}>{s.mensaje}</td>
                {!soloLectura&&<td><div style={{display:"flex",gap:5}}>
                  <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(s)}><Icon name="edit" size={12}/></button>
                  <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(s)}><Icon name="trash" size={12}/></button>
                </div></td>}
              </tr>);
            })}
          </tbody>
        </table></div>
      </div>
      {modal&&<div className="modal-overlay"><div className="modal">
        <h3>{editando?"Editar sugerencia":"Nueva sugerencia"}</h3>
        {editando&&<div className="edit-banner">Editando sugerencia</div>}
        <div className="form-group"><label>Máquina (opcional)</label>
          <select value={form.maquinaId} onChange={e=>setForm({...form,maquinaId:e.target.value})}>
            <option value="">General (todas)</option>
            {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Fecha</label><input type="date" value={form.fecha} onChange={e=>setForm({...form,fecha:e.target.value})}/></div>
        <div className="form-group"><label>Mensaje / Sugerencia</label>
          <textarea value={form.mensaje} onChange={e=>setForm({...form,mensaje:e.target.value})} placeholder="Ej: Podemos colocar este producto nuevo, nos han solicitado..." style={{width:"100%",padding:"9px 12px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:13,outline:"none",fontFamily:"'DM Sans',sans-serif",minHeight:90,resize:"vertical"}}/>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button>
          <button className="btn btn-primary" onClick={doSave}>{editando?"Guardar cambios":"Guardar"}</button>
        </div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto="¿Eliminar esta sugerencia?" onConfirm={()=>{del("sugerencias",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

function Devoluciones({data,save,del,soloLectura=false,esAdmin=false,maqsFiltro=null,sesionUsuario=null}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [mes,setMes]=useState(mesActual());
  const maqActivas=data.maquinas.filter(m=>m.activa&&(!maqsFiltro||maqsFiltro.includes(m.id)));

  // Estado para nuevo registro (multi-producto)
  const EF_HEADER={maquinaId:"",fecha:today(),motivo:MOTIVOS_DEV[0],observacion:""};
  const EF_ITEM={productoId:"",cantidad:""};
  const [formH,setFormH]=useState(EF_HEADER);
  const [items,setItems]=useState([{...EF_ITEM}]);
  const addItem=()=>setItems(i=>[...i,{...EF_ITEM}]);
  const removeItem=idx=>setItems(i=>i.filter((_,j)=>j!==idx));
  const setItem=(idx,f,v)=>setItems(i=>i.map((r,j)=>j===idx?{...r,[f]:v}:r));

  // Estado para edición individual
  const [formEdit,setFormEdit]=useState({maquinaId:"",productoId:"",motivo:MOTIVOS_DEV[0],cantidad:"",fecha:today(),observacion:""});

  const doSave=async()=>{
    if(!formH.maquinaId)return;
    const valid=items.filter(it=>it.productoId&&it.cantidad);
    if(!valid.length)return;
    for(const it of valid){
      const id=uid();
      await save("devoluciones",id,{id,maquinaId:formH.maquinaId,fecha:formH.fecha,motivo:formH.motivo,observacion:formH.observacion,productoId:it.productoId,cantidad:+it.cantidad});
    }
    setModal(false);setFormH(EF_HEADER);setItems([{...EF_ITEM}]);
  };

  const abrirEditar=(d)=>{
    setFormEdit({maquinaId:d.maquinaId,productoId:d.productoId,motivo:d.motivo,cantidad:String(d.cantidad),fecha:d.fecha,observacion:d.observacion||""});
    setEditando(d);
  };
  const doGuardarEdicion=async()=>{
    if(!editando)return;
    save("devoluciones",editando.id,{...editando,...formEdit,cantidad:+formEdit.cantidad});
    setEditando(null);
  };

  const devMes=data.devoluciones.filter(d=>d.fecha?.startsWith(mes));
  const colores={"Producto vencido":"red","Producto con poca venta":"amber","Producto con fallas":"blue"};

  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      <div className="section">
        <div className="section-header">
          <h3>Devolución de productos — {nombreMes(mes)}</h3>
          {!soloLectura&&<button className="btn btn-primary btn-sm" onClick={()=>{setFormH(EF_HEADER);setItems([{...EF_ITEM}]);setModal(true);}}><Icon name="plus" size={13}/> Registrar</button>}
        </div>
        {soloLectura&&<div className="view-only-badge" style={{margin:"12px 16px 0"}}><Icon name="lock" size={13}/> Solo visualización</div>}
        <div className="table-wrap"><table>
          <thead><tr><th>Fecha</th><th>Máquina</th><th>Producto</th><th>Motivo</th><th>Cantidad</th><th>Observación</th>{!soloLectura&&<th>Acciones</th>}</tr></thead>
          <tbody>
            {devMes.length===0
              ?<tr><td colSpan={soloLectura?6:7} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin devoluciones en {nombreMes(mes)}</td></tr>
              :[...devMes].reverse().map(d=>{
                const maq=data.maquinas.find(m=>m.id===d.maquinaId);
                const prod=data.productos.find(p=>p.id===d.productoId);
                const col=colores[d.motivo]||"blue";
                return(<tr key={d.id}>
                  <td style={{color:"var(--muted)",whiteSpace:"nowrap"}}>{d.fecha}</td>
                  <td><strong>{maq?.nombre||"—"}</strong><br/><span style={{fontSize:10,color:"var(--muted)"}}>{maq?.ubicacion}</span></td>
                  <td>{prod?.nombre||"—"}</td>
                  <td><span className={`badge ${col}`}>{d.motivo}</span></td>
                  <td style={{fontWeight:700}}>{d.cantidad||"—"}</td>
                  <td style={{fontSize:11,color:"var(--muted)"}}>{d.observacion||"—"}</td>
                  {!soloLectura&&<td><div style={{display:"flex",gap:5}}>
                    <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(d)}><Icon name="edit" size={12}/></button>
                    {esAdmin&&<button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(d)}><Icon name="trash" size={12}/></button>}
                  </div></td>}
                </tr>);
              })
            }
          </tbody>
        </table></div>
      </div>

      {/* Modal nuevo registro multi-producto */}
      {modal&&<div className="modal-overlay"><div className="modal">
        <h3>Registrar devolución</h3>
        <div className="form-row">
          <div className="form-group"><label>Máquina</label>
            <select value={formH.maquinaId} onChange={e=>setFormH({...formH,maquinaId:e.target.value})}>
              <option value="">Seleccionar...</option>
              {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Fecha</label>
            <input type="date" value={formH.fecha} onChange={e=>setFormH({...formH,fecha:e.target.value})}/>
          </div>
        </div>
        <div className="form-group"><label>Motivo (aplica a todos los productos)</label>
          <select value={formH.motivo} onChange={e=>setFormH({...formH,motivo:e.target.value})}>
            {MOTIVOS_DEV.map(m=><option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Productos a devolver</label>
          <div style={{background:"var(--surface2)",borderRadius:9,padding:10,border:"1px solid var(--border)"}}>
            {items.map((it,idx)=>(
              <div key={idx} className="prod-row">
                <select value={it.productoId} onChange={e=>setItem(idx,"productoId",e.target.value)}>
                  <option value="">Seleccionar producto...</option>
                  {data.productos.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
                <input type="number" value={it.cantidad} onChange={e=>setItem(idx,"cantidad",e.target.value)} placeholder="Cant."/>
                <button className="btn btn-danger btn-sm" style={{padding:"5px 7px"}} onClick={()=>removeItem(idx)} disabled={items.length===1}>✕</button>
              </div>
            ))}
            <button className="add-prod-btn" onClick={addItem}><Icon name="plus" size={12}/> Agregar producto</button>
          </div>
        </div>
        <div className="form-group"><label>Observación general (opcional)</label>
          <input value={formH.observacion} onChange={e=>setFormH({...formH,observacion:e.target.value})} placeholder="Ej: Productos vencidos del lote del 01/06..."/>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>setModal(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={doSave}>Registrar</button>
        </div>
      </div></div>}

      {/* Modal editar registro individual */}
      {editando&&<div className="modal-overlay"><div className="modal">
        <h3>Editar devolución</h3>
        <div className="edit-banner">Editando devolución del {editando.fecha}</div>
        <div className="form-row">
          <div className="form-group"><label>Máquina</label>
            <select value={formEdit.maquinaId} onChange={e=>setFormEdit({...formEdit,maquinaId:e.target.value})}>
              {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Fecha</label>
            <input type="date" value={formEdit.fecha} onChange={e=>setFormEdit({...formEdit,fecha:e.target.value})}/>
          </div>
        </div>
        <div className="form-group"><label>Producto</label>
          <select value={formEdit.productoId} onChange={e=>setFormEdit({...formEdit,productoId:e.target.value})}>
            {data.productos.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Motivo</label>
            <select value={formEdit.motivo} onChange={e=>setFormEdit({...formEdit,motivo:e.target.value})}>
              {MOTIVOS_DEV.map(m=><option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Cantidad</label>
            <input type="number" value={formEdit.cantidad} onChange={e=>setFormEdit({...formEdit,cantidad:e.target.value})}/>
          </div>
        </div>
        <div className="form-group"><label>Observación (opcional)</label>
          <input value={formEdit.observacion} onChange={e=>setFormEdit({...formEdit,observacion:e.target.value})}/>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>setEditando(null)}>Cancelar</button>
          <button className="btn btn-primary" onClick={doGuardarEdicion}>Guardar cambios</button>
        </div>
      </div></div>}

      {confirmDel&&<ConfirmDelete texto={`¿Eliminar esta devolución de "${data.productos.find(p=>p.id===confirmDel.productoId)?.nombre}"?`} onConfirm={()=>{del("devoluciones",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

function ProductosEco({data,save,del}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [iniciado,setIniciado]=useState(false);
  const [form,setForm]=useState({nombre:"",precioVenta:"",proveedor:"",observacion:""});

  // Auto-import from productos if productosEco is empty
  const importarDesdeProductos=()=>{
    data.productos.forEach(p=>{
      if(!data.productosEco.find(pe=>pe.origenId===p.id)){
        const id=uid();
        save("productosEco",id,{id,origenId:p.id,nombre:p.nombre,precioVenta:p.precioVenta||(p.costo*(1+p.margen/100)),proveedor:p.proveedor,observacion:""});
      }
    });
    setIniciado(true);
  };

  const abrirEditar=(p)=>{setForm({nombre:p.nombre,precioVenta:String(p.precioVenta),proveedor:p.proveedor,observacion:p.observacion||""});setEditando(p);setModal(true);};
  const abrirNuevo=()=>{setForm({nombre:"",precioVenta:"",proveedor:"",observacion:""});setEditando(null);setModal(true);};
  const doSave=()=>{
    if(!form.nombre||!form.precioVenta)return;
    if(editando)save("productosEco",editando.id,{...editando,...form,precioVenta:+form.precioVenta});
    else{const id=uid();save("productosEco",id,{id,origenId:null,...form,precioVenta:+form.precioVenta});}
    setModal(false);setForm({nombre:"",precioVenta:"",proveedor:"",observacion:""});setEditando(null);
  };
  return(
    <div>
      {data.productosEco.length===0&&(
        <div style={{background:"rgba(59,130,246,.08)",border:"1px solid rgba(59,130,246,.25)",borderRadius:12,padding:16,marginBottom:14}}>
          <div style={{fontWeight:700,fontSize:14,marginBottom:6}}>📋 Lista independiente de precios económicos</div>
          <p style={{fontSize:12,color:"var(--muted)",marginBottom:12}}>Esta lista es independiente de los productos principales. Puedes importar los productos actuales como base y luego editar los precios por separado.</p>
          <button className="btn btn-primary" onClick={importarDesdeProductos}><Icon name="plus" size={13}/> Importar productos actuales como base</button>
        </div>
      )}
      <div className="section">
        <div className="section-header">
          <h3>Productos económicos</h3>
          <div style={{display:"flex",gap:8}}>
            {data.productosEco.length>0&&<button className="btn btn-secondary btn-sm" onClick={importarDesdeProductos}>↻ Sincronizar nuevos</button>}
            <button className="btn btn-primary btn-sm" onClick={abrirNuevo}><Icon name="plus" size={13}/> Agregar</button>
          </div>
        </div>
        <div className="info-box" style={{margin:"12px 16px 0",fontSize:11}}>
          ⚡ Editar aquí NO modifica los productos principales ni la lista de precios normal.
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>Producto</th><th>Proveedor</th><th>Precio económico</th><th>Observación</th><th>Acciones</th></tr></thead>
          <tbody>
            {data.productosEco.length===0?<tr><td colSpan={5} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin productos económicos aún</td></tr>
            :data.productosEco.map(p=>(
              <tr key={p.id}>
                <td><strong>{p.nombre}</strong></td>
                <td style={{color:"var(--muted)"}}>{p.proveedor}</td>
                <td><span className="precio-real">{fmt(p.precioVenta)}</span></td>
                <td style={{fontSize:11,color:"var(--muted)"}}>{p.observacion||"—"}</td>
                <td><div style={{display:"flex",gap:5}}>
                  <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(p)}><Icon name="edit" size={12}/></button>
                  <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(p)}><Icon name="trash" size={12}/></button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
      {modal&&<div className="modal-overlay"><div className="modal">
        <h3>{editando?"Editar producto económico":"Nuevo producto económico"}</h3>
        {editando&&<div className="edit-banner">✏️ Editando solo la lista económica — no afecta los productos principales</div>}
        <div className="form-group"><label>Nombre del producto</label><input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} placeholder="Ej: Coca Cola 500ml"/></div>
        <div className="form-row">
          <div className="form-group"><label>Precio de venta económico (S/)</label><input type="number" step="0.10" value={form.precioVenta} onChange={e=>setForm({...form,precioVenta:e.target.value})} placeholder="Ej: 2.50"/></div>
          <div className="form-group"><label>Proveedor</label><input value={form.proveedor} onChange={e=>setForm({...form,proveedor:e.target.value})} placeholder="Ej: Backus"/></div>
        </div>
        <div className="form-group"><label>Observación (opcional)</label><input value={form.observacion} onChange={e=>setForm({...form,observacion:e.target.value})} placeholder="Ej: Para máquinas de zona popular"/></div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button>
          <button className="btn btn-primary" onClick={doSave}>{editando?"Guardar cambios":"Guardar"}</button>
        </div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto={`¿Eliminar "${confirmDel.nombre}" de la lista económica?`} onConfirm={()=>{del("productosEco",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

function ListaPreciosEco({data}){
  const [busqueda,setBusqueda]=useState("");
  const conEco2=[...data.productos].sort((a,b)=>a.nombre.localeCompare(b.nombre)).filter(p=>p.precioEco&&(!busqueda||p.nombre.toLowerCase().includes(busqueda.toLowerCase())));
  return(
    <div>
      <SearchBar value={busqueda} onChange={setBusqueda} placeholder="Buscar producto económico..." total={data.productos.filter(p=>p.precioEco).length} filtrado={conEco2.length}/>
    <div className="info-box">Lista de precios económicos — todos los productos con su precio reducido configurado.</div>
      <div className="section">
        <div className="section-header"><h3>Lista de precios económica</h3></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Producto</th><th>Proveedor</th><th>Precio económico</th></tr></thead>
          <tbody>
            {conEco2.length===0
              ?<tr><td colSpan={3} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin precios económicos. El administrador puede agregarlos en Productos.</td></tr>
              :conEco2.map(p=>(
                <tr key={p.id}>
                  <td><strong>{p.nombre}</strong></td>
                  <td style={{color:"var(--muted)"}}>{p.proveedor}</td>
                  <td><span className="precio-eco">{fmt(p.precioEco)}</span></td>
                </tr>
              ))
            }
          </tbody>
        </table></div>
      </div>
    </div>
  );
}


function StockMaquina({data,save,del,soloLectura=false,maqsFiltro=null,sesionUsuario=null,onRecargaGuardada=null}){
  const [modal,setModal]=useState(false);
  const [maqId,setMaqId]=useState("");
  const [fecha,setFecha]=useState(today());
  const [filas,setFilas]=useState([]);
  const [confirmDel,setConfirmDel]=useState(null);
  const [mes,setMes]=useState(mesActual());
  const [busquedaSM,setBusquedaSM]=useState("");
  const [modalSugSM,setModalSugSM]=useState(null);
  const [sugTextoSM,setSugTextoSM]=useState("");
  // Modal mover producto entre máquinas
  const [modalMover,setModalMover]=useState(false);
  const EFM={productoId:"",maqOrigen:"",maqDestino:"",cantidad:"",fecha:today()};
  const [formMover,setFormMover]=useState(EFM);
  const doMover=async()=>{
    if(!formMover.productoId||!formMover.maqOrigen||!formMover.maqDestino||!formMover.cantidad)return;
    if(formMover.maqOrigen===formMover.maqDestino)return;
    const qty=+formMover.cantidad;
    // Registrar como traslado en colección traslados
    const tId=uid();
    await save("traslados",tId,{id:tId,fecha:formMover.fecha,maquinaId:formMover.maqDestino,productoId:formMover.productoId,cantidad:qty,responsable:"Movimiento entre máquinas",origenMaqId:formMover.maqOrigen,origenStockMaquina:false,esMovimiento:true});
    setModalMover(false);setFormMover(EFM);
  };
  const maqActivas=data.maquinas.filter(m=>m.activa&&(!maqsFiltro||maqsFiltro.includes(m.id)));

  const abrirSugSM=(maqId,maqNombre,fecha)=>{setModalSugSM({maqId,maqNombre,fecha});setSugTextoSM("");};
  const guardarSugSM=()=>{
    if(!modalSugSM||!sugTextoSM.trim())return;
    const id=uid();
    save("sugerencias",id,{id,maquinaId:modalSugSM.maqId,mensaje:sugTextoSM.trim(),fecha:modalSugSM.fecha});
    setModalSugSM(null);setSugTextoSM("");
  };
  const getSugSM=(maqId,fecha)=>data.sugerencias.filter(s=>s.maquinaId===maqId&&s.fecha===fecha&&!s.cobId&&!s.tipo);

  // Obtener el último stockFinal registrado para una máquina+producto
  const getStockAnterior=(maqId,productoId)=>{
    const registros=data.stockMaquina
      .filter(r=>r.maquinaId===maqId&&r.registros?.some(rg=>rg.productoId===productoId))
      .sort((a,b)=>b.fecha.localeCompare(a.fecha));
    if(!registros.length)return null;
    const reg=registros[0].registros.find(rg=>rg.productoId===productoId);
    return reg?.stockFinal??null;
  };

  const abrirModal=(maq)=>{
    const mid=maq?maq.id:"";
    setMaqId(mid);
    setFecha(today());
    // Pre-cargar filas ordenadas A-Z con stock anterior automático
    setFilas([...data.productos].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(p=>{
      const anterior=getStockAnterior(mid,p.id);
      return{productoId:p.id,stockAnterior:anterior,residuo:"",traslado:"",fechaVenc:""};
    }));
    setBusquedaSM("");
    setModal(true);
  };

  const setFila=(idx,campo,val)=>setFilas(f=>f.map((r,i)=>i===idx?{...r,[campo]:val}:r));

  // Nueva lógica:
  // Ventas = StockAnterior - Residuo
  // StockFinal = Residuo + Traslado
  const calcVentas=(f)=>{
    if(f.residuo===""||f.stockAnterior===null)return null;
    return Math.max(0,(f.stockAnterior||0)-(+f.residuo||0));
  };
  const calcStockFinal=(f)=>{
    if(f.residuo===""&&f.traslado==="")return null;
    return(+f.residuo||0)+(+f.traslado||0);
  };

  const doSave=async()=>{
    if(!maqId)return;
    const filasValidas=filas.filter(f=>f.residuo!==""||f.traslado!=="");
    if(!filasValidas.length)return;
    const id=uid();
    const maqGuardada=maqId,fechaGuardada=fecha;
    const registros=filasValidas.map(f=>({
      productoId:f.productoId,
      stockAnterior:f.stockAnterior,
      residuo:f.residuo!==""?+f.residuo:null,
      traslado:f.traslado!==""?+f.traslado:null,
      stockFinal:calcStockFinal(f),
      ventasCalculadas:calcVentas(f),
      fechaVenc:f.fechaVenc||null,
    }));
    await save("stockMaquina",id,{id,maquinaId:maqId,fecha,registros});
    // Guardar traslados en la colección de traslados (visible para el admin)
    for(const reg of registros){
      if(reg.traslado>0){
        const tId=uid();
        await save("traslados",tId,{id:tId,fecha,maquinaId:maqId,productoId:reg.productoId,cantidad:reg.traslado,responsable:"Abastecedor",origenStockMaquina:true,fechaVenc:reg.fechaVenc||null});
      }
    }
    // Guardar ventas calculadas automáticamente
    for(const reg of registros){
      if(reg.ventasCalculadas>0&&!(data.maquinas.find(m=>m.id===maqGuardada)?.comercioAtento)){
        const prod=data.productos.find(p=>p.id===reg.productoId);
        const precio=prod?(prod.precioVenta||(prod.costo*(1+prod.margen/100))):0;
        const vId=uid();
        await save("ventas",vId,{id:vId,fecha,maquinaId:maqId,productoId:reg.productoId,cantidad:reg.ventasCalculadas,ingreso:+(precio*reg.ventasCalculadas).toFixed(2),autoCalculado:true});
      }
    }
    setModal(false);setMaqId("");setFilas([]);
    if(onRecargaGuardada)onRecargaGuardada(maqGuardada,fechaGuardada);
  };

  const registrosMes=(data.stockMaquina||[]).filter(r=>r.fecha?.startsWith(mes));
  const porMaq={};
  registrosMes.forEach(r=>{if(!porMaq[r.maquinaId])porMaq[r.maquinaId]=[];porMaq[r.maquinaId].push(r);});

  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      {!soloLectura&&(
        <div style={{marginBottom:16}}>
          {maqsFiltro&&maqsFiltro.length>0&&<div style={{background:"rgba(16,185,129,.08)",border:"1px solid rgba(16,185,129,.25)",borderRadius:10,padding:"10px 14px",marginBottom:12,fontSize:12,color:"var(--green)"}}>
          📅 Mostrando tus <strong>{maqsFiltro.length} máquina(s) asignadas hoy</strong>.
        </div>}
      <div style={{background:"rgba(59,130,246,.08)",border:"1px solid rgba(59,130,246,.2)",borderRadius:10,padding:"12px 16px",fontSize:13,marginBottom:12}}>
            <strong style={{color:"var(--accent2)"}}>Nueva lógica simplificada</strong><br/>
            <span style={{color:"var(--muted)",fontSize:12}}>
              Solo llenas <strong>Residuo</strong> (lo que quedó) y <strong>Traslado</strong> (lo que pusiste).
              El sistema calcula solo: <em>Ventas = Stock anterior − Residuo</em> y <em>Stock final = Residuo + Traslado</em>.
            </span>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:10}}>
            {maqActivas.map(m=>(
              <button key={m.id} onClick={()=>abrirModal(m)}
                style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:10,padding:"12px 14px",cursor:"pointer",textAlign:"left",transition:"border-color .15s"}}
                onMouseEnter={e=>e.currentTarget.style.borderColor="var(--accent)"}
                onMouseLeave={e=>e.currentTarget.style.borderColor="var(--border)"}>
                <div style={{fontSize:13,fontWeight:700,color:"var(--text)",marginBottom:3}}>{m.nombre}</div>
                <div style={{fontSize:10,color:"var(--muted)"}}>{m.ubicacion}</div>
                <div style={{marginTop:8,fontSize:11,color:"var(--accent)"}}>+ Registrar inventario</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Botón mover entre máquinas */}
      {!soloLectura&&maqActivas.length>=2&&(
        <div style={{marginBottom:14}}>
          <button className="btn btn-secondary" onClick={()=>{setFormMover(EFM);setModalMover(true);}}>
            <Icon name="transfer" size={14}/> Mover producto entre máquinas
          </button>
        </div>
      )}

      {/* Historial */}
      {Object.keys(porMaq).length===0
        ?<div className="section"><div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Sin registros en {nombreMes(mes)}.</div></div>
        :Object.entries(porMaq).map(([mId,regs])=>{
          const maq=data.maquinas.find(m=>m.id===mId);
          return(
            <div key={mId} className="section" style={{marginBottom:14}}>
              <div className="section-header">
                <h3>📍 {maq?.nombre||mId} <span style={{fontSize:11,fontWeight:400,color:"var(--muted)"}}>{maq?.ubicacion}</span></h3>
                {(()=>{
                  const ultimoReg=[...regs].sort((a,b)=>b.fecha.localeCompare(a.fecha))[0];
                  const sugs=getSugSM(mId,ultimoReg?.fecha||"");
                  return sugs.length>0
                    ?<button onClick={()=>{setModalSugSM({maqId:mId,maqNombre:maq?.nombre||"",fecha:ultimoReg.fecha});setSugTextoSM(sugs[0].mensaje);}}
                        style={{display:"inline-flex",alignItems:"center",gap:4,padding:"4px 10px",borderRadius:8,border:"none",cursor:"pointer",fontSize:11,fontWeight:600,background:"rgba(245,158,11,.15)",color:"var(--accent)"}}>
                        💡 Ver sugerencia
                      </button>
                    :<button onClick={()=>abrirSugSM(mId,maq?.nombre||"",ultimoReg?.fecha||today())}
                        style={{display:"inline-flex",alignItems:"center",gap:4,padding:"4px 10px",borderRadius:8,border:"1px dashed var(--muted)",cursor:"pointer",fontSize:11,fontWeight:600,background:"transparent",color:"var(--muted)"}}>
                        💡 Agregar sugerencia
                      </button>;
                })()}
              </div>
              <div className="table-wrap"><table>
                <thead><tr><th>Fecha</th><th>Producto</th><th>Stock anterior</th><th>Residuo</th><th>Traslado</th><th>F.Vencimiento</th><th>Stock final</th><th>Ventas</th>{!soloLectura&&<th></th>}</tr></thead>
                <tbody>
                  {[...regs].reverse().flatMap(r=>
                    r.registros.map((reg,i)=>{
                      const prod=data.productos.find(p=>p.id===reg.productoId);
                      const vc=reg.ventasCalculadas;
                      return(
                        <tr key={`${r.id}-${i}`}>
                          {i===0&&<td rowSpan={r.registros.length} style={{color:"var(--muted)",verticalAlign:"middle"}}>{r.fecha}</td>}
                          <td><strong>{prod?.nombre||"—"}</strong></td>
                          <td style={{color:"var(--muted)"}}>{reg.stockAnterior??<span style={{color:"var(--muted)",fontSize:11}}>—</span>}</td>
                          <td style={{color:"var(--muted)"}}>{reg.residuo??<span style={{fontSize:11}}>—</span>}</td>
                          <td style={{color:"var(--accent2)"}}>{reg.traslado??<span style={{fontSize:11}}>—</span>}</td>
                          <td>{(()=>{
                            if(!reg.fechaVenc)return<span style={{color:"var(--muted)",fontSize:11}}>—</span>;
                            const dias=Math.ceil((new Date(reg.fechaVenc)-new Date())/(1000*60*60*24));
                            return<span style={{fontSize:11,fontWeight:600,color:dias<=7?"var(--red)":dias<=30?"var(--accent)":"var(--muted)"}}>{reg.fechaVenc}{dias<=30&&<span style={{marginLeft:3,fontSize:9}}>{dias<=0?"⚠️Vencido":dias<=7?`⚠️${dias}d`:`⚡${dias}d`}</span>}</span>;
                          })()}</td>
                          <td style={{fontWeight:700}}>{reg.stockFinal??<span style={{fontSize:11}}>—</span>}</td>
                          <td><span style={{fontWeight:700,color:vc>0?"var(--green)":vc===0?"var(--muted)":"var(--muted)"}}>{vc!=null?`${vc} uds`:"—"}</span></td>
                          {!soloLectura&&i===0&&<td rowSpan={r.registros.length} style={{verticalAlign:"middle"}}>
                            <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(r)}><Icon name="trash" size={12}/></button>
                          </td>}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table></div>
            </div>
          );
        })
      }

      {/* Modal registro inventario */}
      {modal&&<div className="modal-overlay"><div className="modal" style={{maxWidth:680}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}>
          <h3 style={{margin:0}}>📋 Registrar inventario de máquina</h3>
          <button onClick={()=>setModal(false)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",padding:4,borderRadius:6,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,lineHeight:1}} onMouseEnter={e=>e.currentTarget.style.color="var(--text)"} onMouseLeave={e=>e.currentTarget.style.color="var(--muted)"}>✕</button>
        </div>
        <div className="form-row" style={{marginBottom:14}}>
          <div className="form-group"><label>Máquina</label>
            <select value={maqId} onChange={e=>{setMaqId(e.target.value);const m=maqActivas.find(m=>m.id===e.target.value);if(m)abrirModal(m);}}>
              <option value="">Seleccionar...</option>
              {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Fecha de visita</label><input type="date" value={fecha} onChange={e=>setFecha(e.target.value)}/></div>
        </div>
        {/* Buscador */}
        <div style={{display:"flex",alignItems:"center",gap:8,background:"var(--surface2)",border:`1px solid ${busquedaSM?"var(--accent)":"var(--border)"}`,borderRadius:9,padding:"8px 12px",marginBottom:10,transition:"border-color .15s"}}>
          <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={busquedaSM?"var(--accent)":"var(--muted)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input value={busquedaSM} onChange={e=>setBusquedaSM(e.target.value)}
            placeholder="Buscar producto..."
            style={{background:"none",border:"none",outline:"none",color:"var(--text)",fontSize:13,width:"100%",fontFamily:"'DM Sans',sans-serif"}}/>
          {busquedaSM&&<button onClick={()=>setBusquedaSM("")} style={{background:"none",border:"none",color:"var(--muted)",cursor:"pointer",fontSize:16,padding:0,lineHeight:1,flexShrink:0}}>✕</button>}
        </div>
        {/* Cabecera referencia */}
        <div style={{display:"flex",gap:6,padding:"6px 12px",background:"var(--surface2)",borderRadius:7,marginBottom:8,fontSize:9,fontWeight:700,color:"var(--muted)",textTransform:"uppercase"}}>
          <span style={{flex:1}}>Producto — Residuo / Traslado / Final / Ventas</span>
          <span style={{color:"var(--accent)"}}>Solo llena Residuo y Traslado</span>
        </div>
        <div style={{maxHeight:380,overflowY:"auto",display:"flex",flexDirection:"column",gap:4}}>
          {filas.map((f,realIdx)=>{
            // Filtrar por búsqueda usando el índice REAL para setFila
            const prod=data.productos.find(p=>p.id===f.productoId);
            if(busquedaSM&&!prod?.nombre.toLowerCase().includes(busquedaSM.toLowerCase()))return null;
            const vc=calcVentas(f);
            const sf=calcStockFinal(f);
            const tieneActividad=f.residuo!==""||f.traslado!=="";
            return(
              <div key={f.productoId} style={{background:tieneActividad?"rgba(245,158,11,.06)":"var(--surface2)",borderRadius:9,padding:"10px 12px",border:tieneActividad?"1px solid rgba(245,158,11,.2)":"1px solid var(--border)",marginBottom:2}}>
                {/* Nombre del producto */}
                <div style={{fontWeight:700,fontSize:13,marginBottom:8,color:"var(--text)"}}>{prod?.nombre||"—"}</div>
                {/* Grid de campos */}
                <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:6,marginBottom:f.traslado!==""&&+f.traslado>0?8:0}}>
                  {/* Stock anterior — solo lectura */}
                  <div style={{background:"var(--surface)",borderRadius:6,padding:"6px 8px",textAlign:"center"}}>
                    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",marginBottom:3}}>Anterior</div>
                    <div style={{fontSize:13,fontWeight:700,color:"var(--muted)"}}>{f.stockAnterior!==null?f.stockAnterior:"—"}</div>
                  </div>
                  {/* Residuo — editable con índice REAL */}
                  <div style={{background:"var(--surface)",borderRadius:6,padding:"6px 8px"}}>
                    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",marginBottom:3}}>Residuo</div>
                    <input type="number" min="0" value={f.residuo} onChange={e=>setFila(realIdx,"residuo",e.target.value)} placeholder="0"
                      style={{padding:"3px 0",background:"none",border:"none",borderBottom:"2px solid var(--border)",color:"var(--text)",fontSize:14,fontWeight:700,outline:"none",width:"100%",textAlign:"center"}}/>
                  </div>
                  {/* Traslado — editable con índice REAL */}
                  <div style={{background:"rgba(59,130,246,.07)",borderRadius:6,padding:"6px 8px",border:"1px solid rgba(59,130,246,.2)"}}>
                    <div style={{fontSize:9,color:"var(--accent2)",textTransform:"uppercase",marginBottom:3}}>Traslado</div>
                    <input type="number" min="0" value={f.traslado} onChange={e=>setFila(realIdx,"traslado",e.target.value)} placeholder="0"
                      style={{padding:"3px 0",background:"none",border:"none",borderBottom:"2px solid rgba(59,130,246,.4)",color:"var(--text)",fontSize:14,fontWeight:700,outline:"none",width:"100%",textAlign:"center"}}/>
                  </div>
                  {/* Stock final — calculado */}
                  <div style={{background:"var(--surface)",borderRadius:6,padding:"6px 8px",textAlign:"center"}}>
                    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",marginBottom:3}}>Final</div>
                    <div style={{fontSize:13,fontWeight:700,color:"var(--text)"}}>{sf!==null?sf:"—"}</div>
                  </div>
                  {/* Ventas calculadas */}
                  <div style={{background:vc>0?"rgba(16,185,129,.08)":"var(--surface)",borderRadius:6,padding:"6px 8px",textAlign:"center",border:vc>0?"1px solid rgba(16,185,129,.2)":"none"}}>
                    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",marginBottom:3}}>Ventas</div>
                    <div style={{fontSize:13,fontWeight:700,color:vc>0?"var(--green)":"var(--muted)"}}>{vc!==null?vc:"—"}</div>
                  </div>
                </div>
                {/* Fecha vencimiento — solo si hay traslado */}
                {f.traslado!==""&&+f.traslado>0&&(
                  <div style={{marginTop:6}}>
                    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",marginBottom:3}}>F. Vencimiento</div>
                    <input type="date" value={f.fechaVenc||""} onChange={e=>setFila(realIdx,"fechaVenc",e.target.value)}
                      style={{padding:"5px 8px",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:6,color:f.fechaVenc?"var(--accent)":"var(--muted)",fontSize:12,outline:"none",width:"100%"}}/>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div style={{marginTop:10,padding:"9px 12px",background:"var(--surface2)",borderRadius:8,fontSize:11,color:"var(--muted)"}}>
          💡 <strong>Ant.</strong>: stock del registro anterior (automático) &nbsp;|&nbsp; <strong>Residuo</strong>: cuánto quedó en la máquina &nbsp;|&nbsp; <strong>Traslado</strong>: cuánto pusiste
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>setModal(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={doSave}>Guardar y registrar ventas</button>
        </div>
      </div></div>}
      {/* Modal sugerencia */}
      {modalSugSM&&<div className="modal-overlay">
        <div style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:16,padding:"24px 22px",width:"90%",maxWidth:440,boxShadow:"0 20px 60px rgba(0,0,0,.5)"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:38,height:38,borderRadius:10,background:"rgba(245,158,11,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>💡</div>
              <div>
                <div style={{fontSize:15,fontWeight:700}}>Sugerencia</div>
                <div style={{fontSize:11,color:"var(--muted)",marginTop:1}}>Máquina: <strong style={{color:"var(--accent)"}}>{modalSugSM.maqNombre}</strong> — {modalSugSM.fecha}</div>
              </div>
            </div>
            <CloseBtn onClick={()=>setModalSugSM(null)}/>
          </div>
          <div className="form-group" style={{marginBottom:16}}>
            <label style={{fontSize:11,fontWeight:600,color:"var(--muted)",letterSpacing:".05em",textTransform:"uppercase",display:"block",marginBottom:6}}>Tu sugerencia o comentario</label>
            <textarea autoFocus value={sugTextoSM} onChange={e=>setSugTextoSM(e.target.value)}
              placeholder="Ej: Agregar producto nuevo, revisar precios..."
              style={{width:"100%",padding:"10px 13px",background:"var(--surface2)",border:`1px solid ${sugTextoSM.trim()?"var(--accent)":"var(--border)"}`,borderRadius:9,color:"var(--text)",fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none",minHeight:90,resize:"vertical",transition:"border-color .15s"}}/>
          </div>
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={()=>setModalSugSM(null)} style={{padding:"8px 16px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--muted)",cursor:"pointer",fontSize:13,fontWeight:600}}>Cancelar</button>
            <button onClick={guardarSugSM} style={{padding:"8px 20px",borderRadius:8,border:"none",background:sugTextoSM.trim()?"var(--accent)":"var(--border)",color:sugTextoSM.trim()?"#000":"var(--muted)",cursor:sugTextoSM.trim()?"pointer":"default",fontSize:13,fontWeight:700}}>Guardar</button>
          </div>
        </div>
      </div>}
      {/* Modal mover producto entre máquinas */}
      {modalMover&&<div className="modal-overlay"><div className="modal" style={{maxWidth:440}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}>
          <h3 style={{margin:0}}>🔄 Mover producto entre máquinas</h3>
          <button onClick={()=>setModalMover(false)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",padding:4,borderRadius:6,display:"flex",fontSize:20,lineHeight:1}}>✕</button>
        </div>
        <div className="info-box" style={{fontSize:12,marginBottom:14}}>
          Registra el movimiento de unidades de una máquina a otra. Quedará en el historial de traslados del admin.
        </div>
        <div className="form-group"><label>Producto</label>
          <select value={formMover.productoId} onChange={e=>setFormMover({...formMover,productoId:e.target.value})}>
            <option value="">Seleccionar...</option>
            {[...data.productos].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Máquina origen (sale de aquí)</label>
            <select value={formMover.maqOrigen} onChange={e=>setFormMover({...formMover,maqOrigen:e.target.value})}>
              <option value="">Seleccionar...</option>
              {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Máquina destino (va aquí)</label>
            <select value={formMover.maqDestino} onChange={e=>setFormMover({...formMover,maqDestino:e.target.value})}>
              <option value="">Seleccionar...</option>
              {maqActivas.filter(m=>m.id!==formMover.maqOrigen).map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Cantidad a mover</label>
            <input type="number" min="1" value={formMover.cantidad} onChange={e=>setFormMover({...formMover,cantidad:e.target.value})} placeholder="0"/>
          </div>
          <div className="form-group"><label>Fecha</label>
            <input type="date" value={formMover.fecha} onChange={e=>setFormMover({...formMover,fecha:e.target.value})}/>
          </div>
        </div>
        {formMover.maqOrigen&&formMover.maqOrigen===formMover.maqDestino&&(
          <div style={{color:"var(--red)",fontSize:12,marginBottom:8}}>⚠️ Origen y destino no pueden ser la misma máquina</div>
        )}
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>setModalMover(false)}>Cancelar</button>
          <button className="btn btn-primary" onClick={doMover}
            disabled={!formMover.productoId||!formMover.maqOrigen||!formMover.maqDestino||!formMover.cantidad||formMover.maqOrigen===formMover.maqDestino}>
            Registrar movimiento
          </button>
        </div>
      </div></div>}

      {confirmDel&&<ConfirmDelete texto="¿Eliminar este registro? Las ventas generadas no se eliminarán." onConfirm={()=>{del("stockMaquina",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}


function Tickets({data,save,del,esAdmin=false}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [filtroEstado,setFiltroEstado]=useState("todos");
  const [busqueda,setBusqueda]=useState("");
  const EF={maquinaId:"",tipo:"Dispensador trabado",descripcion:"",prioridad:"Media",estado:"Abierto",fecha:today(),fechaResolucion:"",notas:""};
  const [form,setForm]=useState(EF);

  const doSave=async()=>{
    if(!form.maquinaId||!form.descripcion)return;
    if(editando)await save("tickets",editando.id,{...editando,...form,fechaResolucion:form.fechaResolucion||null});
    else{const id=uid();await save("tickets",id,{id,...form,fechaResolucion:form.fechaResolucion||null});}
    setModal(false);setForm(EF);setEditando(null);
  };
  const abrirEditar=(t)=>{setForm({maquinaId:t.maquinaId,tipo:t.tipo,descripcion:t.descripcion,prioridad:t.prioridad,estado:t.estado,fecha:t.fecha,fechaResolucion:t.fechaResolucion||"",notas:t.notas||""});setEditando(t);setModal(true);};
  const cambiarEstado=async(t,nuevoEstado)=>await save("tickets",t.id,{...t,estado:nuevoEstado,fechaResolucion:nuevoEstado==="Resuelto"?today():t.fechaResolucion});

  const ticketsFiltrados=(data.tickets||[]).filter(t=>{
    const maq=data.maquinas.find(m=>m.id===t.maquinaId);
    const matchEstado=filtroEstado==="todos"||t.estado===filtroEstado;
    const matchBusq=!busqueda||maq?.nombre.toLowerCase().includes(busqueda.toLowerCase())||t.tipo.toLowerCase().includes(busqueda.toLowerCase())||t.descripcion.toLowerCase().includes(busqueda.toLowerCase());
    return matchEstado&&matchBusq;
  }).sort((a,b)=>b.fecha.localeCompare(a.fecha));

  const abiertos=(data.tickets||[]).filter(t=>t.estado==="Abierto").length;
  const enProceso=(data.tickets||[]).filter(t=>t.estado==="En proceso").length;
  const resueltos=(data.tickets||[]).filter(t=>t.estado==="Resuelto").length;
  const PRIOR_COLOR={Alta:"red",Media:"amber",Baja:"blue"};

  return(
    <div>
      <div className="cards">
        {[["🔴 Abiertos",abiertos,"red"],["🟡 En proceso",enProceso,"amber"],["✅ Resueltos",resueltos,"green"]].map(([l,v,col])=>(
          <div key={l} className="card"><div className="card-label">{l}</div><div className={`card-value ${col}`}>{v}</div><div className="card-sub">tickets</div></div>
        ))}
      </div>
      <div style={{marginBottom:14}}>
        <SearchBar value={busqueda} onChange={setBusqueda} placeholder="Buscar por máquina, tipo o descripción..."/>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>
          {["todos",...ESTADOS_TICKET].map(e=>(
            <button key={e} onClick={()=>setFiltroEstado(e)}
              style={{padding:"5px 12px",borderRadius:20,border:"none",cursor:"pointer",fontSize:11,fontWeight:600,background:filtroEstado===e?"var(--accent)":"var(--surface2)",color:filtroEstado===e?"#000":"var(--muted)"}}>
              {e==="todos"?"Todos":e}
            </button>
          ))}
        </div>
        <div style={{display:"flex",justifyContent:"flex-end"}}>
          <button className="btn btn-primary btn-sm" onClick={()=>{setForm(EF);setEditando(null);setModal(true);}}><Icon name="plus" size={13}/> Nuevo ticket</button>
        </div>
      </div>

      {ticketsFiltrados.length===0
        ?<div className="section"><div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Sin tickets{filtroEstado!=="todos"?` con estado "${filtroEstado}"`:""}.</div></div>
        :ticketsFiltrados.map(t=>{
          const maq=data.maquinas.find(m=>m.id===t.maquinaId);
          return(
            <div key={t.id} className="section" style={{marginBottom:12}}>
              <div style={{padding:"14px 16px"}}>
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
                  <div style={{flex:1,minWidth:200}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6,flexWrap:"wrap"}}>
                      <span className={`badge ${COLOR_ESTADO[t.estado]||"blue"}`}>{t.estado}</span>
                      <span className={`badge ${PRIOR_COLOR[t.prioridad]||"blue"}`}>{t.prioridad}</span>
                      <span style={{fontSize:11,color:"var(--muted)"}}>{t.fecha}</span>
                      {t.fechaResolucion&&<span style={{fontSize:11,color:"var(--green)"}}>✅ Resuelto: {t.fechaResolucion}</span>}
                    </div>
                    <div style={{fontWeight:700,fontSize:14,marginBottom:3}}>📍 {maq?.nombre||"—"} <span style={{fontWeight:400,fontSize:11,color:"var(--muted)"}}>{maq?.ubicacion}</span></div>
                    <div style={{fontSize:12,color:"var(--accent)",marginBottom:4}}>{t.tipo}</div>
                    <div style={{fontSize:13,lineHeight:1.5}}>{t.descripcion}</div>
                    {t.notas&&<div style={{fontSize:11,color:"var(--muted)",marginTop:5,fontStyle:"italic"}}>📝 {t.notas}</div>}
                  </div>
                  <div style={{display:"flex",flexDirection:"column",gap:7,alignItems:"flex-end"}}>
                    <div style={{display:"flex",gap:5,flexWrap:"wrap",justifyContent:"flex-end"}}>
                      {ESTADOS_TICKET.filter(e=>e!==t.estado).map(e=>(
                        <button key={e} onClick={()=>cambiarEstado(t,e)}
                          style={{padding:"4px 10px",borderRadius:7,border:"1px solid var(--border)",background:"var(--surface2)",cursor:"pointer",fontSize:10,fontWeight:600,color:"var(--muted)"}}>
                          → {e}
                        </button>
                      ))}
                    </div>
                    <div style={{display:"flex",gap:5}}>
                      <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(t)}><Icon name="edit" size={12}/></button>
                      {esAdmin&&<button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(t)}><Icon name="trash" size={12}/></button>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })
      }

      {modal&&<div className="modal-overlay">
        <div style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:16,padding:"24px 22px",width:"90%",maxWidth:540,maxHeight:"92vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,.5)"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20}}>
            <div style={{width:40,height:40,borderRadius:10,background:"rgba(239,68,68,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>🔧</div>
            <div>
              <div style={{fontSize:16,fontWeight:700}}>{editando?"Editar ticket":"Nuevo ticket"}</div>
              {editando&&<div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>Ticket #{editando.id?.slice(-4)}</div>}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label>Máquina</label>
              <select value={form.maquinaId} onChange={e=>setForm({...form,maquinaId:e.target.value})}>
                <option value="">Seleccionar...</option>
                {data.maquinas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
              </select>
            </div>
            <div className="form-group"><label>Fecha</label><input type="date" value={form.fecha} onChange={e=>setForm({...form,fecha:e.target.value})}/></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label>Tipo de falla</label>
              <select value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})}>
                {TIPOS_FALLA.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group"><label>Prioridad</label>
              <div style={{display:"flex",gap:6}}>
                {["Alta","Media","Baja"].map(p=>{
                  const col={Alta:"var(--red)",Media:"var(--accent)",Baja:"var(--accent2)"}[p];
                  const sel=form.prioridad===p;
                  return(<button key={p} onClick={()=>setForm({...form,prioridad:p})}
                    style={{flex:1,padding:"8px",borderRadius:8,border:`2px solid ${sel?col:"var(--border)"}`,background:sel?`${col}20`:"var(--surface2)",color:sel?col:"var(--muted)",cursor:"pointer",fontSize:12,fontWeight:700,transition:"all .15s"}}>
                    {p}
                  </button>);
                })}
              </div>
            </div>
          </div>
          <div className="form-group"><label>Descripción del problema</label>
            <textarea value={form.descripcion} onChange={e=>setForm({...form,descripcion:e.target.value})}
              placeholder="Describe el problema con detalle..."
              style={{minHeight:80,resize:"vertical",width:"100%",padding:"9px 12px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none"}}/>
          </div>
          {editando&&<div className="form-row">
            <div className="form-group"><label>Estado</label>
              <div style={{display:"flex",gap:6}}>
                {ESTADOS_TICKET.map(e=>{
                  const col={"Abierto":"var(--red)","En proceso":"var(--accent)","Resuelto":"var(--green)"}[e];
                  const sel=form.estado===e;
                  return(<button key={e} onClick={()=>setForm({...form,estado:e})}
                    style={{flex:1,padding:"6px 4px",borderRadius:8,border:`2px solid ${sel?col:"var(--border)"}`,background:sel?`${col}20`:"var(--surface2)",color:sel?col:"var(--muted)",cursor:"pointer",fontSize:10,fontWeight:700,transition:"all .15s"}}>
                    {e}
                  </button>);
                })}
              </div>
            </div>
            <div className="form-group"><label>Fecha resolución</label><input type="date" value={form.fechaResolucion} onChange={e=>setForm({...form,fechaResolucion:e.target.value})}/></div>
          </div>}
          <div className="form-group"><label>Notas adicionales (opcional)</label>
            <input value={form.notas} onChange={e=>setForm({...form,notas:e.target.value})} placeholder="Ej: Revisar resorte del dispensador 3..."/>
          </div>
          <div style={{display:"flex",gap:9,justifyContent:"flex-end",marginTop:16}}>
            <button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button>
            <button className="btn btn-primary" onClick={doSave}>{editando?"Guardar cambios":"Crear ticket"}</button>
          </div>
        </div>
      </div>}
      {confirmDel&&<ConfirmDelete texto="¿Eliminar este ticket?" onConfirm={()=>{del("tickets",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

function ControlSencillo({data,save,del,esAdmin=false,sesionUsuario=null}){
  const [modalEntregar,setModalEntregar]=useState(false);
  const [modalUso,setModalUso]=useState(null);
  const [modalDev,setModalDev]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [mes,setMes]=useState(mesActual());
  const [fMonedas,setFMonedas]=useState(MONEDAS.reduce((o,m)=>({...o,[m]:""}),{}));
  const [fAbas,setFAbas]=useState(sesionUsuario?.nombre||"");
  const [fFecha,setFFecha]=useState(today());
  const [fNota,setFNota]=useState("");
  const [uMaqId,setUMaqId]=useState("");
  const [uMonedas,setUMonedas]=useState(MONEDAS.reduce((o,m)=>({...o,[m]:""}),{}));
  const [uFecha,setUFecha]=useState(today());
  const [dMonedas,setDMonedas]=useState(MONEDAS.reduce((o,m)=>({...o,[m]:""}),{}));
  const [dFecha,setDFecha]=useState(today());
  const maqActivas=data.maquinas.filter(m=>m.activa);
  // ControlSencillo no filtra máquinas (el sencillo es por día completo)
  const totalMonedas=(obj)=>MONEDAS.reduce((s,m)=>s+(+obj[m]||0)*m,0);

  const doEntregar=()=>{
    const total=totalMonedas(fMonedas);
    if(total<=0)return;
    const id=uid();
    const detalle=MONEDAS.filter(m=>+fMonedas[m]>0).map(m=>({moneda:m,cantidad:+fMonedas[m],subtotal:+(+fMonedas[m]*m).toFixed(2)}));
    save("sencillo",id,{id,fecha:fFecha,responsable:fAbas,totalEntregado:+total.toFixed(2),detalle,usos:[],devolucion:null,nota:fNota,cerrado:false});
    setModalEntregar(false);
    setFMonedas(MONEDAS.reduce((o,m)=>({...o,[m]:""}),{}));setFAbas("");setFNota("");setFFecha(today());
  };

  const doRegistrarUso=(reg)=>{
    const total=totalMonedas(uMonedas);
    if(total<=0||!uMaqId)return;
    const maq=maqActivas.find(m=>m.id===uMaqId);
    const detalle=MONEDAS.filter(m=>+uMonedas[m]>0).map(m=>({moneda:m,cantidad:+uMonedas[m],subtotal:+(+uMonedas[m]*m).toFixed(2)}));
    const nuevosUsos=[...(reg.usos||[]),{fecha:uFecha,maquinaId:uMaqId,maqNombre:maq?.nombre||"",total:+total.toFixed(2),detalle}];
    save("sencillo",reg.id,{...reg,usos:nuevosUsos});
    setModalUso(null);setUMaqId("");setUFecha(today());setUMonedas(MONEDAS.reduce((o,m)=>({...o,[m]:""}),{}));
  };

  const doRegistrarDevolucion=(reg)=>{
    const total=totalMonedas(dMonedas);
    if(total<=0)return;
    const detalle=MONEDAS.filter(m=>+dMonedas[m]>0).map(m=>({moneda:m,cantidad:+dMonedas[m],subtotal:+(+dMonedas[m]*m).toFixed(2)}));
    save("sencillo",reg.id,{...reg,devolucion:{fecha:dFecha,total:+total.toFixed(2),detalle},cerrado:true});
    setModalDev(null);setDFecha(today());setDMonedas(MONEDAS.reduce((o,m)=>({...o,[m]:""}),{}));
  };

  const MonedasInput=({valores,onChange,label})=>(
    <div style={{background:"var(--surface2)",borderRadius:9,padding:"12px 14px",border:"1px solid var(--border)",marginBottom:10}}>
      <div style={{fontSize:10,fontWeight:700,color:"var(--muted)",textTransform:"uppercase",marginBottom:10}}>{label}</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
        {MONEDAS.map(m=>(
          <div key={m} style={{background:"var(--surface)",borderRadius:7,padding:"8px 10px",border:"1px solid var(--border)"}}>
            <div style={{fontSize:10,color:"var(--muted)",marginBottom:4}}>S/ {m.toFixed(2)}</div>
            <input type="number" min="0" value={valores[m]} onChange={e=>onChange({...valores,[m]:e.target.value})} placeholder="0"
              style={{width:"100%",background:"none",border:"none",outline:"none",color:"var(--text)",fontSize:14,fontWeight:700,fontFamily:"'DM Sans',sans-serif"}}/>
            {+valores[m]>0&&<div style={{fontSize:9,color:"var(--accent)",marginTop:2}}>= S/ {(+valores[m]*m).toFixed(2)}</div>}
          </div>
        ))}
      </div>
      <div style={{marginTop:10,padding:"6px 10px",background:"rgba(245,158,11,.1)",borderRadius:7,fontSize:12,fontWeight:700,color:"var(--accent)"}}>
        Total: {fmt(totalMonedas(valores))}
      </div>
    </div>
  );

  const sencilloMes=(data.sencillo||[]).filter(s=>s.fecha?.startsWith(mes));

  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>
      <div className="cards">
        <div className="card"><div className="card-label">Entregado</div><div className="card-value amber">{fmt(sencilloMes.reduce((s,r)=>s+(r.totalEntregado||0),0))}</div><div className="card-sub">{sencilloMes.length} entregas</div></div>
        <div className="card"><div className="card-label">Usado en máquinas</div><div className="card-value blue">{fmt(sencilloMes.reduce((s,r)=>s+(r.usos||[]).reduce((a,u)=>a+(u.total||0),0),0))}</div></div>
        <div className="card"><div className="card-label">Devuelto</div><div className="card-value green">{fmt(sencilloMes.reduce((s,r)=>s+(r.devolucion?.total||0),0))}</div></div>
      </div>
      {esAdmin&&<div style={{marginBottom:14}}><button className="btn btn-primary" onClick={()=>setModalEntregar(true)}><Icon name="plus" size={14}/> Entregar sencillo al abastecedor</button></div>}
      {sencilloMes.length===0
        ?<div className="section"><div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Sin registros en {nombreMes(mes)}.</div></div>
        :sencilloMes.map(reg=>{
          const totalUsado=(reg.usos||[]).reduce((s,u)=>s+(u.total||0),0);
          const totalDev=reg.devolucion?.total||0;
          const diferencia=+(reg.totalEntregado-totalUsado-totalDev).toFixed(2);
          const cuadra=Math.abs(diferencia)<0.01;
          return(
            <div key={reg.id} className="section" style={{marginBottom:14}}>
              <div className="section-header">
                <div>
                  <h3>💵 {reg.fecha} <span style={{fontWeight:400,fontSize:12,color:"var(--muted)"}}>— {reg.responsable||"Sin responsable"}</span></h3>
                  {reg.nota&&<div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{reg.nota}</div>}
                </div>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <span style={{display:"inline-flex",alignItems:"center",gap:5,padding:"3px 10px",borderRadius:20,fontSize:10,fontWeight:700,background:reg.cerrado?"rgba(16,185,129,.15)":"rgba(245,158,11,.15)",color:reg.cerrado?"var(--green)":"var(--accent)"}}>
                    {reg.cerrado?"✅ Liquidado":"⏳ Pendiente"}
                  </span>
                  {esAdmin&&<button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(reg)}><Icon name="trash" size={12}/></button>}
                </div>
              </div>
              <div style={{padding:"12px 16px",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:10,borderBottom:"1px solid var(--border)"}}>
                {[["Entregado",fmt(reg.totalEntregado),"var(--accent)"],["Usado",fmt(totalUsado),"var(--accent2)"],["Devuelto",fmt(totalDev),"var(--green)"],["Diferencia",fmt(diferencia),cuadra?"var(--green)":"var(--red)"]].map(([l,v,col])=>(
                  <div key={l} style={{background:"var(--surface2)",borderRadius:8,padding:"8px 12px"}}>
                    <div style={{fontSize:10,color:"var(--muted)",marginBottom:3}}>{l}</div>
                    <div style={{fontSize:14,fontWeight:700,color:col}}>{v}</div>
                  </div>
                ))}
              </div>
              <div style={{padding:"10px 16px",borderBottom:"1px solid var(--border)"}}>
                <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",marginBottom:6,textTransform:"uppercase"}}>Detalle entregado</div>
                <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                  {(reg.detalle||[]).map((d,i)=>(
                    <span key={i} style={{padding:"3px 9px",borderRadius:20,background:"rgba(245,158,11,.12)",color:"var(--accent)",fontSize:11,fontWeight:600}}>
                      {d.cantidad}× S/{d.moneda.toFixed(2)} = {fmt(d.subtotal)}
                    </span>
                  ))}
                </div>
              </div>
              {(reg.usos||[]).length>0&&<div style={{padding:"10px 16px",borderBottom:"1px solid var(--border)"}}>
                <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",marginBottom:6,textTransform:"uppercase"}}>Usado en máquinas</div>
                {reg.usos.map((u,i)=>(
                  <div key={i} style={{display:"flex",justifyContent:"space-between",marginBottom:4,padding:"6px 10px",background:"rgba(59,130,246,.06)",borderRadius:7,fontSize:12}}>
                    <span><strong>{u.maqNombre}</strong> — {u.fecha}</span>
                    <span style={{fontWeight:700,color:"var(--accent2)"}}>{fmt(u.total)}</span>
                  </div>
                ))}
              </div>}
              {reg.devolucion&&<div style={{padding:"10px 16px",borderBottom:"1px solid var(--border)"}}>
                <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",marginBottom:6,textTransform:"uppercase"}}>Devolución</div>
                <div style={{display:"flex",justifyContent:"space-between",padding:"6px 10px",background:"rgba(16,185,129,.08)",borderRadius:7,fontSize:12}}>
                  <span>Devuelto el {reg.devolucion.fecha}</span>
                  <span style={{fontWeight:700,color:"var(--green)"}}>{fmt(reg.devolucion.total)}</span>
                </div>
              </div>}
              {!reg.cerrado&&<div style={{padding:"10px 16px",display:"flex",gap:8,flexWrap:"wrap"}}>
                <button className="btn btn-secondary btn-sm" onClick={()=>{setModalUso(reg);setUMaqId("");setUFecha(today());setUMonedas(MONEDAS.reduce((o,m)=>({...o,[m]:""}),{}));}}>
                  <Icon name="machine" size={12}/> Uso en máquina
                </button>
                <button className="btn btn-secondary btn-sm" onClick={()=>{setModalDev(reg);setDFecha(today());setDMonedas(MONEDAS.reduce((o,m)=>({...o,[m]:""}),{}));}}>
                  <Icon name="money" size={12}/> Registrar devolución
                </button>
              </div>}
            </div>
          );
        })
      }
      {modalEntregar&&<div className="modal-overlay"><div className="modal" style={{maxWidth:520}}>
        <h3>💵 Entregar sencillo</h3>
        <div className="form-row">
          <div className="form-group"><label>Responsable</label><input value={fAbas} onChange={e=>setFAbas(e.target.value)} placeholder="Nombre del abastecedor"/></div>
          <div className="form-group"><label>Fecha</label><input type="date" value={fFecha} onChange={e=>setFFecha(e.target.value)}/></div>
        </div>
        <MonedasInput valores={fMonedas} onChange={setFMonedas} label="Monedas entregadas"/>
        <div className="form-group"><label>Nota (opcional)</label><input value={fNota} onChange={e=>setFNota(e.target.value)} placeholder="Ej: Para máquinas del centro..."/></div>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setModalEntregar(false)}>Cancelar</button><button className="btn btn-primary" onClick={doEntregar}>Registrar entrega</button></div>
      </div></div>}
      {modalUso&&<div className="modal-overlay"><div className="modal" style={{maxWidth:520}}>
        <h3>Uso de sencillo en máquina</h3>
        <div className="edit-banner">Saldo aprox.: {fmt(modalUso.totalEntregado-(modalUso.usos||[]).reduce((s,u)=>s+(u.total||0),0))}</div>
        <div className="form-row">
          <div className="form-group"><label>Máquina</label>
            <select value={uMaqId} onChange={e=>setUMaqId(e.target.value)}>
              <option value="">Seleccionar...</option>
              {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Fecha</label><input type="date" value={uFecha} onChange={e=>setUFecha(e.target.value)}/></div>
        </div>
        <MonedasInput valores={uMonedas} onChange={setUMonedas} label="Monedas usadas"/>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setModalUso(null)}>Cancelar</button><button className="btn btn-primary" onClick={()=>doRegistrarUso(modalUso)}>Guardar</button></div>
      </div></div>}
      {modalDev&&<div className="modal-overlay"><div className="modal" style={{maxWidth:520}}>
        <h3>Devolución de sencillo</h3>
        <div className="edit-banner">Entregado: {fmt(modalDev.totalEntregado)} | Usado: {fmt((modalDev.usos||[]).reduce((s,u)=>s+(u.total||0),0))}</div>
        <div className="form-group"><label>Fecha</label><input type="date" value={dFecha} onChange={e=>setDFecha(e.target.value)}/></div>
        <MonedasInput valores={dMonedas} onChange={setDMonedas} label="Monedas devueltas"/>
        <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setModalDev(null)}>Cancelar</button><button className="btn btn-primary" onClick={()=>doRegistrarDevolucion(modalDev)}>Confirmar</button></div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto="¿Eliminar este registro de sencillo?" onConfirm={()=>{del("sencillo",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── Alerta: máquinas a las que les falta subir el reporte de ventas de Atento ───
const _ddmm=(iso)=>{const p=String(iso||"").split("-");return p.length===3?p[2]+"/"+p[1]:iso;};
function ventasFaltantes(data){
  const ayer=sumarDias(ahoraLocal().fecha,-1);
  const ultima={};
  (data.ventas||[]).forEach(v=>{if(v.origen==="atento"&&v.fecha&&(!ultima[v.maquinaId]||v.fecha>ultima[v.maquinaId]))ultima[v.maquinaId]=v.fecha;});
  const out=[];
  (data.maquinas||[]).filter(m=>m.activa).forEach(m=>{
    const u=ultima[m.id];
    if(!u){if(String(m.comercioAtento||"").trim())out.push({maq:m,ultima:null,desde:null,dias:null});return;}
    if(u>=ayer)return;
    const desde=sumarDias(u,1);
    const dias=Math.round((new Date(ayer+"T12:00:00")-new Date(desde+"T12:00:00"))/86400000)+1;
    out.push({maq:m,ultima:u,desde,hasta:ayer,dias});
  });
  return out.sort((a,b)=>(b.dias||999)-(a.dias||999));
}

// ─── Pre-Kit: qué se vendió en la máquina + qué llevar (y qué más se puede llevar) ───
// Cada venta toma su producto: el que trae la venta, o el de la foto (planograma) vigente en esa fecha.
function ventasPorProductoMaq(data,maqId,desde,hasta){
  const planes=(data.planogramas||[]).filter(p=>p.maquinaId===maqId)
    .sort((a,b)=>((a.fecha||"")+(a.hora||"")).localeCompare((b.fecha||"")+(b.hora||"")));
  const prods=data.productos||[];
  const porNombre={};prods.forEach(p=>{porNombre[String(p.nombre||"").trim().toLowerCase()]=p;});
  const res={};let sinId=0,sinIdMonto=0,primera=null;
  (data.ventas||[]).filter(v=>v.maquinaId===maqId&&(v.fecha||"")>=desde&&(!hasta||(v.fecha||"")<=hasta)).forEach(v=>{
    if(!primera||v.fecha<primera)primera=v.fecha;
    let prodId=v.productoId||null,nombre=null;
    if(!prodId){
      let plan=null;for(const p of planes){if((p.fecha||"")<=(v.fecha||""))plan=p;else break;}
      const it=plan?(plan.espirales||[]).find(e=>_normEspC(e.espiral)===_normEspC(v.espiral)):null;
      if(it&&!esVacioTxt(it.producto)){
        prodId=it.productoId||(porNombre[String(it.producto).trim().toLowerCase()]||{}).id||null;
        nombre=String(it.producto).trim();
      }
    }
    if(prodId){const p=prods.find(x=>x.id===prodId);if(p)nombre=p.nombre;}
    const key=prodId?"p"+prodId:(nombre?"n"+nombre.toLowerCase():"e"+_normEspC(v.espiral));
    if(!prodId&&!nombre){sinId+=(v.cantidad||1);sinIdMonto+=(v.ingreso||0);nombre="Sin identificar (Cod. "+(v.espiral||"?")+")";}
    if(!res[key])res[key]={key,productoId:prodId,nombre,qty:0,ingreso:0,espirales:new Set(),identificado:!!(prodId||!nombre.startsWith("Sin identificar"))};
    const r=res[key];r.qty+=(v.cantidad||1);r.ingreso+=(v.ingreso||0);if(v.espiral)r.espirales.add(_normEspC(v.espiral));
  });
  return{lista:Object.values(res).sort((a,b)=>b.qty-a.qty),sinId,sinIdMonto,primera};
}

function PreKit({data,maqsFiltro=null}){
  const [maqId,setMaqId]=useState("");
  const [periodo,setPeriodo]=useState(30);
  const [cobertura,setCobertura]=useState(7);
  const maqActivas=data.maquinas.filter(m=>m.activa&&(!maqsFiltro||maqsFiltro.includes(m.id)));
  const maq=data.maquinas.find(m=>m.id===maqId);
  const hoyISO=ahoraLocal().fecha;
  const desde=sumarDias(hoyISO,-periodo);

  const calc=useMemo(()=>{
    if(!maqId)return null;
    const {lista,sinId,sinIdMonto,primera}=ventasPorProductoMaq(data,maqId,desde);
    // Días reales con historial (si la máquina tiene menos datos que el periodo, no se subestima la venta diaria)
    const diasBase=primera?Math.max(1,Math.min(periodo,Math.round((new Date(hoyISO+"T12:00:00")-new Date(primera+"T12:00:00"))/86400000)+1)):periodo;
    // Stock actual en máquina: último registro de "Stock por máquina"
    const regs=data.stockMaquina.filter(r=>r.maquinaId===maqId).sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||""));
    const ult=regs[0];
    const stockMaq=(pid)=>{if(!ult)return null;const g=(ult.registros||[]).find(r=>r.productoId===pid);return g?(g.stockFinal??0):0;};
    const almacen=(pid)=>(data.stock.find(s=>s.productoId===pid)?.cantidad)||0;
    const vencAlm=(pid)=>{const ls=(data.lotes||[]).filter(l=>l.productoId===pid&&l.cantidadActual>0&&l.fechaVencimiento).map(l=>l.fechaVencimiento).sort();return ls[0]||null;};
    const filas=lista.map(r=>{
      const promDia=r.qty/diasBase;
      const enMaq=r.productoId?stockMaq(r.productoId):null;
      const necesita=Math.ceil(promDia*cobertura);
      const llevar=r.productoId?Math.max(0,necesita-(enMaq||0)):null;
      const alm=r.productoId?almacen(r.productoId):null;
      return{...r,espirales:[...r.espirales].sort((a,b)=>(parseInt(a,10)||0)-(parseInt(b,10)||0)),promDia,enMaq,necesita,llevar,alm};
    });
    const idsMaq=new Set(filas.map(f=>f.productoId).filter(Boolean));
    // Productos que hoy están en la foto vigente de esta máquina
    const planVig=(data.planogramas||[]).filter(p=>p.maquinaId===maqId).sort((a,b)=>((b.fecha||"")+(b.hora||"")).localeCompare((a.fecha||"")+(a.hora||"")))[0];
    const enFoto=new Set((planVig?.espirales||[]).map(e=>e.productoId).filter(Boolean));
    // Qué se vende en las demás máquinas (para sugerir productos adicionales)
    const otras={};
    data.maquinas.filter(m=>m.activa&&m.id!==maqId).forEach(m=>{
      ventasPorProductoMaq(data,m.id,desde).lista.forEach(r=>{if(r.productoId){otras[r.productoId]=(otras[r.productoId]||0)+r.qty;}});
    });
    const adicionales=data.productos.filter(p=>!idsMaq.has(p.id)&&!enFoto.has(p.id)&&almacen(p.id)>0)
      .map(p=>({prod:p,vendidoOtras:otras[p.id]||0,alm:almacen(p.id),venc:vencAlm(p.id)}))
      .sort((a,b)=>b.vendidoOtras-a.vendidoOtras||b.alm-a.alm).slice(0,15);
    const totalLlevar=filas.reduce((s,f)=>s+(f.llevar||0),0);
    const insuf=filas.filter(f=>f.llevar>0&&f.llevar>f.alm);
    return{filas,sinId,sinIdMonto,diasBase,ult,adicionales,totalLlevar,insuf,tieneFoto:!!planVig};
  },[data,maqId,periodo,cobertura,desde,hoyISO]);

  const sel={padding:"8px 10px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:13,outline:"none"};
  const totalUds=calc?calc.filas.reduce((s,f)=>s+f.qty,0):0;
  const totalIng=calc?calc.filas.reduce((s,f)=>s+f.ingreso,0):0;

  return(
    <div>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"flex-end",marginBottom:16}}>
        <div className="form-group" style={{flex:"1 1 240px",marginBottom:0}}>
          <label>Máquina</label>
          <select value={maqId} onChange={e=>setMaqId(e.target.value)} style={{...sel,width:"100%"}}>
            <option value="">Seleccionar máquina...</option>
            {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre} — {m.ubicacion}</option>)}
          </select>
        </div>
        <div className="form-group" style={{marginBottom:0}}>
          <label>Ventas de los últimos</label>
          <select value={periodo} onChange={e=>setPeriodo(+e.target.value)} style={sel}>
            <option value={7}>7 días</option><option value={15}>15 días</option><option value={30}>30 días</option><option value={60}>60 días</option>
          </select>
        </div>
        <div className="form-group" style={{marginBottom:0}}>
          <label>Cubrir con stock para</label>
          <select value={cobertura} onChange={e=>setCobertura(+e.target.value)} style={sel}>
            <option value={3}>3 días</option><option value={7}>7 días</option><option value={10}>10 días</option><option value={15}>15 días</option>
          </select>
        </div>
      </div>

      {!maqId&&<div style={{background:"rgba(59,130,246,.08)",border:"1px solid rgba(59,130,246,.2)",borderRadius:10,padding:"12px 16px",fontSize:12,color:"var(--muted)"}}>
        Elige una máquina para ver <strong>qué productos se vendieron</strong> (según las ventas de Atento y la foto de la máquina) y <strong>cuántas unidades llevar</strong>.
      </div>}

      {calc&&(
        <>
          <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:14}}>
            <div className="card" style={{padding:"8px 14px",minWidth:110}}><div className="card-label">Unidades vendidas</div><div className="card-value blue">{totalUds}</div><div className="card-sub">{calc.diasBase} días con datos</div></div>
            <div className="card" style={{padding:"8px 14px",minWidth:110}}><div className="card-label">Ingreso</div><div className="card-value green">{fmt(totalIng)}</div></div>
            <div className="card" style={{padding:"8px 14px",minWidth:110}}><div className="card-label">Total a llevar</div><div className="card-value" style={{color:"var(--accent)"}}>{calc.totalLlevar} uds</div><div className="card-sub">para {cobertura} días</div></div>
          </div>

          {calc.sinId>0&&(
            <div className="alert-box" style={{marginBottom:12}}>
              <Icon name="alert" size={14}/>
              <span><strong>{calc.sinId} venta(s) ({fmt(calc.sinIdMonto)})</strong> no tienen producto porque no hay foto de la máquina para esas espirales. Sube la foto (con "foto pasada" si es antigua) para identificarlas.</span>
            </div>
          )}
          {!calc.ult&&calc.filas.some(f=>f.productoId)&&(
            <div style={{background:"rgba(245,158,11,.08)",border:"1px solid rgba(245,158,11,.25)",borderRadius:10,padding:"8px 12px",fontSize:12,color:"var(--muted)",marginBottom:12}}>
              Esta máquina no tiene registros en <strong>Stock por máquina</strong>, así que "En máquina" se asume en 0 y "Llevar" muestra la necesidad completa.
            </div>
          )}
          {calc.insuf.length>0&&(
            <div className="alert-box" style={{marginBottom:12}}>
              <Icon name="alert" size={14}/>
              <span><strong>{calc.insuf.length} producto(s)</strong> sin stock suficiente en almacén para cubrir lo que se necesita.</span>
            </div>
          )}

          <div className="section">
            <div className="section-header"><h3>🛒 Productos vendidos en {maq?.nombre} (últimos {periodo} días)</h3></div>
            <div className="table-wrap"><table>
              <thead><tr><th>#</th><th>Producto</th><th>Espirales</th><th>Vendidas</th><th>Ingreso</th><th>Venta/día</th><th>En máquina</th><th>Almacén</th><th style={{color:"var(--accent)"}}>Llevar</th></tr></thead>
              <tbody>
                {calc.filas.length===0
                  ?<tr><td colSpan={9} style={{textAlign:"center",color:"var(--muted)",padding:20}}>Sin ventas en este periodo. Sube el reporte de Atento de esta máquina.</td></tr>
                  :calc.filas.map((r,i)=>{
                    const falta=r.llevar>0&&r.llevar>r.alm;
                    return(
                      <tr key={r.key}>
                        <td style={{color:"var(--muted)"}}>{i+1}</td>
                        <td><strong>{r.nombre}</strong></td>
                        <td style={{color:"var(--muted)",fontSize:11}}>{r.espirales.join(", ")||"—"}</td>
                        <td style={{fontWeight:700}}>{r.qty}</td>
                        <td>{fmt(r.ingreso)}</td>
                        <td style={{color:"var(--muted)"}}>{r.promDia.toFixed(1)}</td>
                        <td>{r.productoId?(r.enMaq==null?"—":r.enMaq):"—"}</td>
                        <td style={{color:r.productoId?(falta?"var(--red)":"var(--green)"):"var(--muted)",fontWeight:600}}>{r.productoId?<>{r.alm}{falta&&" ⚠️"}</>:"—"}</td>
                        <td>{r.productoId
                          ?<span style={{display:"inline-flex",padding:"4px 14px",borderRadius:8,background:r.llevar>0?"rgba(245,158,11,.15)":"var(--surface2)",color:r.llevar>0?"var(--accent)":"var(--muted)",fontWeight:700,fontSize:13}}>{r.llevar>0?r.llevar+" uds":"✓ OK"}</span>
                          :<span style={{fontSize:11,color:"var(--muted)"}}>Sube la foto</span>}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table></div>
          </div>

          <div className="section" style={{marginTop:16}}>
            <div className="section-header"><h3>➕ Productos adicionales que podemos llevar</h3></div>
            <div style={{fontSize:11,color:"var(--muted)",marginBottom:8}}>Hay en almacén y no están hoy en esta máquina. Ordenados por lo que más se vende en tus otras máquinas.</div>
            <div className="table-wrap"><table>
              <thead><tr><th>Producto</th><th>Vendido en otras máquinas</th><th>Disponible en almacén</th><th>Vence</th></tr></thead>
              <tbody>
                {calc.adicionales.length===0
                  ?<tr><td colSpan={4} style={{textAlign:"center",color:"var(--muted)",padding:20}}>No hay otros productos con stock en almacén.</td></tr>
                  :calc.adicionales.map(a=>(
                    <tr key={a.prod.id}>
                      <td><strong>{a.prod.nombre}</strong></td>
                      <td style={{fontWeight:700,color:a.vendidoOtras>0?"var(--green)":"var(--muted)"}}>{a.vendidoOtras>0?a.vendidoOtras+" uds":"Sin historial"}</td>
                      <td>{a.alm} uds</td>
                      <td style={{fontSize:12}}>{a.venc?badgeDiasVenc(diasHasta(a.venc)):"—"}</td>
                    </tr>
                  ))}
              </tbody>
            </table></div>
          </div>
        </>
      )}
    </div>
  );
}

function ReportesRanking({data}){
  const [mes,setMes]=useState(mesActual());
  const [maqFiltro,setMaqFiltro]=useState("todas");
  const maqActivas=data.maquinas.filter(m=>m.activa);

  const ventasMes=data.ventas.filter(v=>{
    const matchMes=v.fecha?.startsWith(mes);
    const matchMaq=maqFiltro==="todas"||v.maquinaId===maqFiltro;
    return matchMes&&matchMaq;
  });

  // Mensajes flotantes: dónde se vendió cada producto
  const lineasMaq=(porMaq)=>Object.entries(porMaq||{}).sort((a,b)=>b[1]-a[1]).map(([id,q])=>{const m=data.maquinas.find(x=>x.id===id);return "📍 "+((m&&m.nombre)||"Máquina")+" — "+((m&&String(m.ubicacion||"").trim())||"Sin ubicación registrada")+" · "+q+(q===1?" unidad":" unidades");});

  // Ranking por producto
  const porProducto={};
  ventasMes.forEach(v=>{
    if(!porProducto[v.productoId])porProducto[v.productoId]={productoId:v.productoId,unidades:0,ingresos:0,maquinas:new Set(),porMaq:{}};
    porProducto[v.productoId].unidades+=v.cantidad||0;
    porProducto[v.productoId].ingresos+=v.ingreso||0;
    porProducto[v.productoId].maquinas.add(v.maquinaId);
    porProducto[v.productoId].porMaq[v.maquinaId]=(porProducto[v.productoId].porMaq[v.maquinaId]||0)+(v.cantidad||0);
  });
  const rankingProductos=Object.values(porProducto).sort((a,b)=>b.unidades-a.unidades).map((r,i)=>({...r,rank:i+1,maquinas:r.maquinas.size}));

  // Ranking por máquina
  const porMaquina={};
  ventasMes.forEach(v=>{
    if(!porMaquina[v.maquinaId])porMaquina[v.maquinaId]={maquinaId:v.maquinaId,unidades:0,ingresos:0,productos:new Set()};
    porMaquina[v.maquinaId].unidades+=v.cantidad||0;
    porMaquina[v.maquinaId].ingresos+=v.ingreso||0;
    porMaquina[v.maquinaId].productos.add(v.productoId);
  });
  const rankingMaquinas=Object.values(porMaquina).sort((a,b)=>b.ingresos-a.ingresos).map((r,i)=>({...r,rank:i+1,productos:r.productos.size}));

  const totalUds=ventasMes.reduce((s,v)=>s+(v.cantidad||0),0);
  const totalIng=ventasMes.reduce((s,v)=>s+(v.ingreso||0),0);
  const maxUds=rankingProductos[0]?.unidades||1;

  const medallaColor=(rank)=>rank===1?"#f59e0b":rank===2?"#94a3b8":rank===3?"#cd7f32":"var(--muted)";

  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>

      {/* Filtro máquina */}
      <div className="filtro-bar" style={{marginBottom:16}}>
        <span className="filtro-label"><Icon name="filter" size={13}/> Máquina:</span>
        <select value={maqFiltro} onChange={e=>setMaqFiltro(e.target.value)}>
          <option value="todas">Todas</option>
          {maqActivas.map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}
        </select>
      </div>

      <div className="cards">
        <div className="card"><div className="card-label">Total unidades</div><div className="card-value blue">{totalUds}</div><div className="card-sub">{ventasMes.length} registros</div></div>
        <div className="card"><div className="card-label">Total ingresos</div><div className="card-value green">{fmt(totalIng)}</div><div className="card-sub">{nombreMes(mes)}</div></div>
        <div className="card"><div className="card-label">Productos distintos</div><div className="card-value amber">{Object.keys(porProducto).length}</div><div className="card-sub">vendidos en el mes</div></div>
      </div>

      {/* Ranking productos */}
      <div className="section" style={{marginBottom:16}}>
        <div className="section-header"><h3>🏆 Productos más vendidos — {nombreMes(mes)}</h3></div>
        {rankingProductos.length===0
          ?<div style={{padding:20,textAlign:"center",color:"var(--muted)"}}>Sin ventas en {nombreMes(mes)}.</div>
          :<div style={{padding:"8px 16px 16px"}}>
            {rankingProductos.map(r=>{
              const prod=data.productos.find(p=>p.id===r.productoId);
              const pct=totalUds>0?(r.unidades/totalUds*100).toFixed(1):0;
              const barW=(r.unidades/maxUds*100);
              return(
                <div key={r.productoId} style={{marginBottom:14}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}>
                    <span style={{fontSize:15,fontWeight:900,color:medallaColor(r.rank),minWidth:24,textAlign:"center"}}>
                      {r.rank<=3?["🥇","🥈","🥉"][r.rank-1]:r.rank}
                    </span>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                        <Tip titulo={prod?.nombre||"Sin vincular al catálogo"} lineas={lineasMaq(r.porMaq)}><span style={{fontSize:13,fontWeight:600}}>{prod?.nombre||"—"}</span></Tip>
                        <div style={{display:"flex",gap:12,fontSize:12}}>
                          <span style={{color:"var(--accent2)",fontWeight:700}}>{r.unidades} uds</span>
                          <span style={{color:"var(--green)",fontWeight:700}}>{fmt(r.ingresos)}</span>
                          <span style={{color:"var(--muted)"}}>{pct}%</span>
                        </div>
                      </div>
                      <div style={{height:6,background:"var(--surface2)",borderRadius:4,overflow:"hidden"}}>
                        <div style={{height:"100%",width:`${barW}%`,background:r.rank===1?"var(--accent)":r.rank===2?"var(--accent2)":"var(--green)",borderRadius:4,transition:"width .4s"}}/>
                      </div>
                    </div>
                  </div>
                  <div style={{paddingLeft:34,fontSize:10,color:"var(--muted)"}}>Vendido en {r.maquinas} máquina(s)</div>
                </div>
              );
            })}
          </div>
        }
      </div>

      {/* Ranking máquinas */}
      {maqFiltro==="todas"&&(
        <div className="section">
          <div className="section-header"><h3>📍 Máquinas más rentables — {nombreMes(mes)}</h3></div>
          {rankingMaquinas.length===0
            ?<div style={{padding:20,textAlign:"center",color:"var(--muted)"}}>Sin datos.</div>
            :<div className="table-wrap"><table>
              <thead><tr><th>#</th><th>Máquina</th><th>Ubicación</th><th>Unidades</th><th>Ingresos</th><th>Productos</th></tr></thead>
              <tbody>
                {rankingMaquinas.map(r=>{
                  const maq=data.maquinas.find(m=>m.id===r.maquinaId);
                  return(
                    <tr key={r.maquinaId}>
                      <td style={{fontWeight:900,color:medallaColor(r.rank),fontSize:15}}>{r.rank<=3?["🥇","🥈","🥉"][r.rank-1]:r.rank}</td>
                      <td><Tip titulo={maq?.nombre||"—"} lineas={["📍 "+(String((maq&&maq.ubicacion)||"").trim()||"Sin ubicación registrada")]}><strong>{maq?.nombre||"—"}</strong></Tip></td>
                      <td style={{color:"var(--muted)",fontSize:11}}>{maq?.ubicacion}</td>
                      <td style={{color:"var(--accent2)",fontWeight:700}}>{r.unidades} uds</td>
                      <td style={{color:"var(--green)",fontWeight:700}}>{fmt(r.ingresos)}</td>
                      <td><span className="badge blue">{r.productos}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          }
        </div>
      )}
    </div>
  );
}




function CierreDia({data}){
  const [fecha,setFecha]=useState(today());

  // ── Cobranzas del día ──────────────────────────────────────────────────────
  const cobranzasDia=data.cobranzas.filter(c=>c.fecha===fecha);
  const totalCobrado=cobranzasDia.reduce((s,c)=>s+(c.monto||0),0);
  const totalVerificado=cobranzasDia.filter(c=>c.verificado).reduce((s,c)=>s+(c.monto||0),0);
  const totalPendiente=totalCobrado-totalVerificado;
  const totalSencilloCob=cobranzasDia.reduce((s,c)=>s+(c.sencillo||0),0);

  // ── Sencillo del día ───────────────────────────────────────────────────────
  const sencilloDia=data.sencillo.filter(s=>s.fecha===fecha);
  const totalEntregado=sencilloDia.reduce((s,r)=>s+(r.totalEntregado||0),0);
  const totalUsado=sencilloDia.reduce((s,r)=>s+(r.usos||[]).reduce((a,u)=>a+(u.total||0),0),0);
  const totalDevuelto=sencilloDia.reduce((s,r)=>s+(r.devolucion?.total||0),0);
  const sencilloPendiente=totalEntregado-totalUsado-totalDevuelto;

  // ── Neto del día ───────────────────────────────────────────────────────────
  const netoEsperado=totalCobrado-totalEntregado;
  const netoReal=totalVerificado-totalEntregado+totalDevuelto;

  // ── Agrupado por abastecedor ───────────────────────────────────────────────
  const porResponsable={};
  cobranzasDia.forEach(c=>{
    const r=c.responsable||"Sin nombre";
    if(!porResponsable[r])porResponsable[r]={nombre:r,maquinas:[],total:0,verificado:0,pendiente:0};
    const maq=data.maquinas.find(m=>m.id===c.maquinaId);
    porResponsable[r].maquinas.push({nombre:maq?.nombre||"—",ubicacion:maq?.ubicacion||"",monto:c.monto||0,verificado:!!c.verificado,sencillo:c.sencillo||0,comentario:data.sugerencias.find(s=>s.cobId===c.id)?.mensaje||null});
    porResponsable[r].total+=c.monto||0;
    if(c.verificado)porResponsable[r].verificado+=c.monto||0;
    else porResponsable[r].pendiente+=c.monto||0;
  });

  const STATUS_COLOR={true:"var(--green)",false:"var(--accent)"};

  return(
    <div>
      {/* Selector de fecha */}
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20,background:"var(--surface)",border:"1px solid var(--border)",borderRadius:12,padding:"12px 16px"}}>
        <Icon name="calendar" size={16}/>
        <span style={{fontWeight:700,fontSize:15}}>Cierre del día</span>
        <input type="date" value={fecha} onChange={e=>setFecha(e.target.value)}
          style={{marginLeft:"auto",padding:"7px 12px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none"}}/>
      </div>

      {/* Cards resumen */}
      <div className="cards" style={{marginBottom:16}}>
        <div className="card">
          <div className="card-label">💰 Total cobrado</div>
          <div className="card-value green">{fmt(totalCobrado)}</div>
          <div className="card-sub">{cobranzasDia.length} máquinas</div>
        </div>
        <div className="card">
          <div className="card-label">✅ Verificado</div>
          <div className="card-value green">{fmt(totalVerificado)}</div>
          <div className="card-sub">{cobranzasDia.filter(c=>c.verificado).length} confirmados</div>
        </div>
        <div className="card">
          <div className="card-label">⏳ Pendiente verificar</div>
          <div className="card-value amber">{fmt(totalPendiente)}</div>
          <div className="card-sub">{cobranzasDia.filter(c=>!c.verificado).length} por revisar</div>
        </div>
        <div className="card">
          <div className="card-label">💵 Sencillo entregado</div>
          <div className="card-value blue">{fmt(totalEntregado)}</div>
          <div className="card-sub">vs {fmt(totalDevuelto)} devuelto</div>
        </div>
        <div className="card">
          <div className="card-label">{Math.abs(sencilloPendiente)<0.01?"✅ Sencillo cuadrado":"⚠️ Sencillo pendiente"}</div>
          <div className={`card-value ${Math.abs(sencilloPendiente)<0.01?"green":"red"}`}>{fmt(Math.abs(sencilloPendiente))}</div>
          <div className="card-sub">{Math.abs(sencilloPendiente)<0.01?"Todo devuelto":"Por devolver/rendir"}</div>
        </div>
        <div className="card">
          <div className="card-label">📊 Neto esperado</div>
          <div className="card-value green">{fmt(netoEsperado)}</div>
          <div className="card-sub">Cobrado − sencillo</div>
        </div>
      </div>

      {/* Sin datos */}
      {cobranzasDia.length===0&&sencilloDia.length===0&&(
        <div className="section"><div style={{padding:32,textAlign:"center",color:"var(--muted)",fontSize:14}}>
          <div style={{fontSize:40,marginBottom:12}}>📭</div>
          Sin registros para el {fecha}
        </div></div>
      )}

      {/* Detalle por abastecedor */}
      {Object.values(porResponsable).map(r=>(
        <div key={r.nombre} className="section" style={{marginBottom:14}}>
          <div className="section-header">
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:36,height:36,borderRadius:9,background:"rgba(245,158,11,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>🔧</div>
              <div>
                <div style={{fontWeight:700,fontSize:14}}>{r.nombre}</div>
                <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{r.maquinas.length} máquina(s) visitadas</div>
              </div>
            </div>
            <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
              {[["Cobrado",fmt(r.total),"var(--green)"],["Verificado",fmt(r.verificado),"var(--green)"],["Pendiente",fmt(r.pendiente),"var(--accent)"]].map(([l,v,col])=>(
                <div key={l} style={{textAlign:"center",background:"var(--surface2)",borderRadius:8,padding:"6px 12px"}}>
                  <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase"}}>{l}</div>
                  <div style={{fontSize:13,fontWeight:700,color:col}}>{v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Tabla máquinas */}
          <div className="table-wrap"><table>
            <thead><tr><th>Máquina</th><th>Ubicación</th><th>Monto</th><th>Sencillo usado</th><th>Estado</th><th>Comentario</th></tr></thead>
            <tbody>
              {r.maquinas.map((m,i)=>(
                <tr key={i}>
                  <td><strong>{m.nombre}</strong></td>
                  <td style={{color:"var(--muted)",fontSize:11}}>{m.ubicacion}</td>
                  <td style={{color:"var(--green)",fontWeight:700}}>{fmt(m.monto)}</td>
                  <td>{m.sencillo>0?<span style={{fontSize:11,fontWeight:600,color:"var(--accent2)"}}>{fmt(m.sencillo)}</span>:<span style={{color:"var(--muted)",fontSize:11}}>—</span>}</td>
                  <td>
                    <span style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 9px",borderRadius:20,fontSize:10,fontWeight:700,background:m.verificado?"rgba(16,185,129,.15)":"rgba(245,158,11,.15)",color:STATUS_COLOR[m.verificado]}}>
                      {m.verificado?"✅ Correcto":"⏳ Pendiente"}
                    </span>
                  </td>
                  <td style={{fontSize:11,color:"var(--muted)",fontStyle:m.comentario?"italic":"normal"}}>{m.comentario||"—"}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      ))}

      {/* Sencillo del día */}
      {sencilloDia.length>0&&(
        <div className="section">
          <div className="section-header"><h3>💵 Control de sencillo del día</h3></div>
          <div style={{padding:"12px 16px"}}>
            {sencilloDia.map(reg=>{
              const usado=(reg.usos||[]).reduce((s,u)=>s+(u.total||0),0);
              const devuelto=reg.devolucion?.total||0;
              const diff=+(reg.totalEntregado-usado-devuelto).toFixed(2);
              const cuadra=Math.abs(diff)<0.01;
              return(
                <div key={reg.id} style={{background:"var(--surface2)",borderRadius:10,padding:"12px 14px",marginBottom:10,border:`1px solid ${cuadra?"rgba(16,185,129,.3)":"rgba(245,158,11,.3)"}`}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8,marginBottom:8}}>
                    <div style={{fontWeight:600}}>{reg.responsable||"Sin nombre"}</div>
                    <span style={{fontSize:10,fontWeight:700,padding:"3px 9px",borderRadius:20,background:cuadra?"rgba(16,185,129,.15)":"rgba(245,158,11,.15)",color:cuadra?"var(--green)":"var(--accent)"}}>
                      {cuadra?"✅ Cuadrado":`⚠️ Pendiente ${fmt(diff)}`}
                    </span>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(100px,1fr))",gap:8}}>
                    {[["Entregado",fmt(reg.totalEntregado),"var(--accent)"],["Usado",fmt(usado),"var(--accent2)"],["Devuelto",fmt(devuelto),"var(--green)"],["Diferencia",fmt(diff),cuadra?"var(--green)":"var(--red)"]].map(([l,v,col])=>(
                      <div key={l} style={{background:"var(--surface)",borderRadius:7,padding:"7px 10px"}}>
                        <div style={{fontSize:9,color:"var(--muted)",marginBottom:2,textTransform:"uppercase"}}>{l}</div>
                        <div style={{fontSize:13,fontWeight:700,color:col}}>{v}</div>
                      </div>
                    ))}
                  </div>
                  {reg.nota&&<div style={{marginTop:8,fontSize:11,color:"var(--muted)",fontStyle:"italic"}}>📝 {reg.nota}</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Línea de cierre */}
      {(cobranzasDia.length>0||sencilloDia.length>0)&&(
        <div style={{background:"rgba(16,185,129,.08)",border:"1px solid rgba(16,185,129,.25)",borderRadius:12,padding:"16px 18px",marginTop:8}}>
          <div style={{fontSize:13,fontWeight:700,color:"var(--green)",marginBottom:10}}>📊 Resumen de cierre</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
            {[
              ["Total cobranza",fmt(totalCobrado),"var(--green)"],
              ["Sencillo entregado",fmt(totalEntregado),"var(--red)"],
              ["Neto esperado",fmt(netoEsperado),"var(--green)"],
              ["Verificado",fmt(totalVerificado),"var(--green)"],
              ["Sin verificar",fmt(totalPendiente),"var(--amber)"],
              ["Sencillo pendiente",fmt(Math.max(0,sencilloPendiente)),"var(--accent)"],
            ].map(([l,v,col])=>(
              <div key={l} style={{background:"var(--surface)",borderRadius:9,padding:"10px 13px"}}>
                <div style={{fontSize:10,color:"var(--muted)",marginBottom:3,textTransform:"uppercase"}}>{l}</div>
                <div style={{fontSize:15,fontWeight:700,color:col}}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


function Personal({data,save,del}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [busqueda,setBusqueda]=useState("");
  const [verDetalle,setVerDetalle]=useState(null);
  const EF={nombre:"",rol:ROLES_PERSONAL[0],turno:TURNOS[0],sueldo:"",telefono:"",dni:"",fechaIngreso:today(),activo:true,notas:""};
  const [form,setForm]=useState(EF);

  const doSave=async()=>{
    if(!form.nombre||!form.sueldo)return;
    if(editando)await save("personal",editando.id,{...editando,...form,sueldo:+form.sueldo});
    else{const id=uid();await save("personal",id,{id,...form,sueldo:+form.sueldo});}
    setModal(false);setForm(EF);setEditando(null);
  };
  const abrirEditar=(p)=>{
    setForm({nombre:p.nombre,rol:p.rol,turno:p.turno,sueldo:String(p.sueldo),telefono:p.telefono||"",dni:p.dni||"",fechaIngreso:p.fechaIngreso||today(),activo:p.activo!==false,notas:p.notas||""});
    setEditando(p);setModal(true);
  };
  const toggleActivo=async(p)=>await save("personal",p.id,{...p,activo:!p.activo});

  const personalFiltrado=[...data.personal]
    .sort((a,b)=>a.nombre.localeCompare(b.nombre))
    .filter(p=>!busqueda||p.nombre.toLowerCase().includes(busqueda.toLowerCase())||p.rol.toLowerCase().includes(busqueda.toLowerCase()));

  const activos=data.personal.filter(p=>p.activo!==false);
  const totalSueldos=activos.reduce((s,p)=>s+(p.sueldo||0),0);
  const ROL_COLOR={Abastecedor:"blue",Almacenero:"green",Supervisor:"amber",Administrador:"red",Otro:"blue"};

  return(
    <div>
      {/* Cards resumen */}
      <div className="cards">
        <div className="card"><div className="card-label">Personal activo</div><div className="card-value blue">{activos.length}</div><div className="card-sub">{data.personal.filter(p=>p.activo===false).length} inactivos</div></div>
        <div className="card"><div className="card-label">Planilla mensual</div><div className="card-value amber">{fmt(totalSueldos)}</div><div className="card-sub">Solo activos</div></div>
        {ROLES_PERSONAL.filter(r=>data.personal.some(p=>p.rol===r&&p.activo!==false)).map(r=>(
          <div key={r} className="card"><div className="card-label">{r}s</div><div className="card-value green">{data.personal.filter(p=>p.rol===r&&p.activo!==false).length}</div></div>
        ))}
      </div>

      <SearchBar value={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o rol..." total={data.personal.length} filtrado={personalFiltrado.length}/>

      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:14}}>
        <button className="btn btn-primary" onClick={()=>{setForm(EF);setEditando(null);setModal(true);}}><Icon name="plus" size={14}/> Agregar personal</button>
      </div>

      {personalFiltrado.length===0
        ?<div className="section"><div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Sin personal registrado.</div></div>
        :<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:12}}>
          {personalFiltrado.map(p=>(
            <div key={p.id} className="section" style={{marginBottom:0}}>
              <div style={{padding:"14px 16px"}}>
                {/* Header card */}
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:12}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <div style={{width:42,height:42,borderRadius:10,background:`rgba(${p.activo!==false?"59,130,246":"100,116,139"},0.15)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>
                      {p.rol==="Abastecedor"?"🔧":p.rol==="Almacenero"?"🏭":p.rol==="Supervisor"?"👁️":p.rol==="Administrador"?"🔐":"👤"}
                    </div>
                    <div>
                      <div style={{fontWeight:700,fontSize:14}}>{p.nombre}</div>
                      <div style={{display:"flex",gap:6,marginTop:3,flexWrap:"wrap"}}>
                        <span className={`badge ${ROL_COLOR[p.rol]||"blue"}`}>{p.rol}</span>
                        <span style={{fontSize:10,color:"var(--muted)"}}>{p.turno}</span>
                      </div>
                    </div>
                  </div>
                  <span style={{fontSize:10,fontWeight:700,padding:"3px 8px",borderRadius:20,background:p.activo!==false?"rgba(16,185,129,.15)":"rgba(239,68,68,.15)",color:p.activo!==false?"var(--green)":"var(--red)",flexShrink:0}}>
                    {p.activo!==false?"Activo":"Inactivo"}
                  </span>
                </div>
                {/* Info */}
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:10}}>
                  <div style={{background:"var(--surface2)",borderRadius:7,padding:"7px 10px"}}>
                    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",marginBottom:2}}>Sueldo/mes</div>
                    <div style={{fontSize:14,fontWeight:700,color:"var(--accent)"}}>{fmt(p.sueldo)}</div>
                  </div>
                  <div style={{background:"var(--surface2)",borderRadius:7,padding:"7px 10px"}}>
                    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",marginBottom:2}}>Ingreso</div>
                    <div style={{fontSize:12,fontWeight:600}}>{p.fechaIngreso||"—"}</div>
                  </div>
                  {p.telefono&&<div style={{background:"var(--surface2)",borderRadius:7,padding:"7px 10px"}}>
                    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",marginBottom:2}}>Teléfono</div>
                    <div style={{fontSize:12}}>{p.telefono}</div>
                  </div>}
                  {p.dni&&<div style={{background:"var(--surface2)",borderRadius:7,padding:"7px 10px"}}>
                    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",marginBottom:2}}>DNI</div>
                    <div style={{fontSize:12}}>{p.dni}</div>
                  </div>}
                </div>
                {p.notas&&<div style={{fontSize:11,color:"var(--muted)",fontStyle:"italic",marginBottom:10,padding:"6px 8px",background:"var(--surface2)",borderRadius:6}}>📝 {p.notas}</div>}
                {/* Acciones */}
                <div style={{display:"flex",gap:6}}>
                  <button className="btn btn-secondary btn-sm" style={{flex:1}} onClick={()=>abrirEditar(p)}><Icon name="edit" size={12}/> Editar</button>
                  <button className="btn btn-secondary btn-sm" style={{color:p.activo!==false?"var(--red)":"var(--green)"}} onClick={()=>toggleActivo(p)}>
                    {p.activo!==false?"Desactivar":"Activar"}
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(p)}><Icon name="trash" size={12}/></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      }

      {/* Modal crear/editar */}
      {modal&&<div className="modal-overlay"><div className="modal" style={{maxWidth:500}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
          <h3 style={{margin:0}}>{editando?"Editar personal":"Agregar personal"}</h3>
          <CloseBtn onClick={()=>{setModal(false);setEditando(null);}}/>
        </div>
        {editando&&<div className="edit-banner">Editando: <strong>{editando.nombre}</strong></div>}
        <div className="form-row">
          <div className="form-group"><label>Nombre completo</label>
            <input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} placeholder="Ej: Juan Pérez García"/>
          </div>
          <div className="form-group"><label>DNI</label>
            <input value={form.dni} onChange={e=>setForm({...form,dni:e.target.value})} placeholder="12345678"/>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Rol</label>
            <select value={form.rol} onChange={e=>setForm({...form,rol:e.target.value})}>
              {ROLES_PERSONAL.map(r=><option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Turno</label>
            <select value={form.turno} onChange={e=>setForm({...form,turno:e.target.value})}>
              {TURNOS.map(t=><option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Sueldo mensual (S/)</label>
            <input type="number" step="0.01" value={form.sueldo} onChange={e=>setForm({...form,sueldo:e.target.value})} placeholder="Ej: 1500.00"/>
          </div>
          <div className="form-group"><label>Teléfono</label>
            <input value={form.telefono} onChange={e=>setForm({...form,telefono:e.target.value})} placeholder="999-888-777"/>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Fecha de ingreso</label>
            <input type="date" value={form.fechaIngreso} onChange={e=>setForm({...form,fechaIngreso:e.target.value})}/>
          </div>
          {editando&&<div className="form-group"><label>Estado</label>
            <select value={form.activo} onChange={e=>setForm({...form,activo:e.target.value==="true"})}>
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </select>
          </div>}
        </div>
        <div className="form-group"><label>Notas (opcional)</label>
          <input value={form.notas} onChange={e=>setForm({...form,notas:e.target.value})} placeholder="Ej: Conductor con licencia, experiencia en vending..."/>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button>
          <button className="btn btn-primary" onClick={doSave} disabled={!form.nombre||!form.sueldo}>{editando?"Guardar cambios":"Agregar"}</button>
        </div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto={`¿Eliminar a "${confirmDel.nombre}" del registro de personal?`} onConfirm={()=>{del("personal",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}


// ─── PANTALLA DE REGISTRO (link único) ────────────────────────────────────────
function RegistroScreen({usuario,onRegistrado}){
  const [pass,setPass]=useState("");
  const [pass2,setPass2]=useState("");
  const [error,setError]=useState("");
  const [listo,setListo]=useState(false);
  const doRegistrar=async()=>{
    if(pass.length<6){setError("La contraseña debe tener al menos 6 caracteres");return;}
    if(pass!==pass2){setError("Las contraseñas no coinciden");return;}
    await onRegistrado(pass);setListo(true);
  };
  if(listo)return(
    <div className="login-screen"><div className="login-card" style={{textAlign:"center"}}>
      <div style={{fontSize:50,marginBottom:12}}>✅</div>
      <h3 style={{color:"#f1f5f9",marginBottom:8}}>¡Registro completado!</h3>
      <p style={{color:"#64748b",fontSize:13,marginBottom:20}}>Ya puedes ingresar con tu DNI y contraseña.</p>
      <button className="btn btn-primary" style={{width:"100%",justifyContent:"center",padding:13}} onClick={()=>window.location.href=window.location.pathname}>Ir al inicio de sesión</button>
    </div></div>
  );
  return(
    <div className="login-screen"><div className="login-card">
      <div className="login-logo"><div style={{display:"flex",justifyContent:"center",marginBottom:12}}><Logo/></div><p>Registro de usuario</p></div>
      <div style={{background:"rgba(16,185,129,.1)",border:"1px solid rgba(16,185,129,.3)",borderRadius:10,padding:"12px 14px",marginBottom:20}}>
        <div style={{fontSize:13,fontWeight:700,color:"#10b981",marginBottom:4}}>Bienvenido, {usuario.nombre}</div>
        <div style={{fontSize:11,color:"#64748b"}}>DNI: {usuario.dni} · Rol: {usuario.rol||"Abastecedor"}</div>
      </div>
      <div className="form-group"><label>Crear contraseña</label>
        <input type="password" value={pass} onChange={e=>{setPass(e.target.value);setError("");}} placeholder="Mínimo 6 caracteres" autoFocus/>
      </div>
      <div className="form-group" style={{marginBottom:14}}><label>Confirmar contraseña</label>
        <input type="password" value={pass2} onChange={e=>{setPass2(e.target.value);setError("");}} onKeyDown={e=>e.key==="Enter"&&doRegistrar()} placeholder="Repite la contraseña"/>
        {error&&<div style={{color:"var(--red)",fontSize:12,marginTop:5}}>⚠️ {error}</div>}
      </div>
      <button className="btn btn-primary" style={{width:"100%",justifyContent:"center",padding:13,fontSize:14}} onClick={doRegistrar}>Crear contraseña e ingresar</button>
    </div></div>
  );
}

// ─── GESTIÓN DE USUARIOS ──────────────────────────────────────────────────────
function GestionUsuarios({data,save,del}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [busqueda,setBusqueda]=useState("");
  const [linkCopiado,setLinkCopiado]=useState(null);
  const EF={zonas:[],nombre:"",dni:"",rol:"abastecedor",rolId:"",password:"",crearPass:true,sueldo:"",tieneAcceso:true,telefono:"",turno:TURNOS[0],fechaIngreso:today(),notas:""};
  const [form,setForm]=useState(EF);
  const generarToken=()=>Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
  const baseUrl=window.location.origin+window.location.pathname;
  const doSave=async()=>{
    if(!form.nombre||!form.dni)return;
    setModal(false);setForm(EF);setEditando(null);
    const extra={zonas:form.rol==="abastecedor"?(form.zonas||[]).join(","):"",sueldo:+form.sueldo||0,telefono:form.telefono||"",turno:form.turno||"",fechaIngreso:form.fechaIngreso||null,notas:form.notas||"",tieneAcceso:!!form.tieneAcceso};
    if(editando){
      const upd={...editando,nombre:form.nombre,dni:form.dni,rol:form.rol,rolId:form.tieneAcceso?(form.rolId||null):null,...extra};
      if(form.tieneAcceso&&form.password)upd.password=form.password;
      // Si ahora entra al sistema y todavía no tiene cómo ingresar, se genera su link de registro
      if(form.tieneAcceso&&!upd.password&&!upd.token)upd.token=generarToken();
      if(!form.tieneAcceso){upd.password=null;upd.token=null;}
      await save("usuarios",editando.id,upd);
    }else{
      const id=uid();
      const token=form.tieneAcceso&&!form.crearPass?generarToken():null;
      const password=form.tieneAcceso&&form.crearPass&&form.password?form.password:null;
      await save("usuarios",id,{id,nombre:form.nombre,dni:form.dni,rol:form.rol,rolId:form.tieneAcceso?(form.rolId||null):null,...extra,activo:true,token,password,creadoEn:today()});
    }
  };
  // Al editar se carga TODO, incluido el rol personalizado (antes se perdía al guardar)
  const abrirEditar=(u)=>{setForm({zonas:String(u.zonas||"").split(",").map(x=>x.trim()).filter(Boolean),nombre:u.nombre||"",dni:u.dni||"",rol:u.rol,rolId:u.rolId||"",password:"",crearPass:true,sueldo:u.sueldo?String(u.sueldo):"",tieneAcceso:u.tieneAcceso!==false,telefono:u.telefono||"",turno:u.turno||TURNOS[0],fechaIngreso:u.fechaIngreso||today(),notas:u.notas||""});setEditando(u);setModal(true);};
  const rolesPers=(data.roles||[]).filter(r=>!['rol_admin','rol_abastecedor','rol_almacenero'].includes(r.id)&&r.activo!==false);
  const copiarLink=(u)=>{
    const link=baseUrl+"?registro="+u.token;
    navigator.clipboard.writeText(link).then(()=>{setLinkCopiado(u.id);setTimeout(()=>setLinkCopiado(null),2500);});
  };
  const toggleActivo=(u)=>save("usuarios",u.id,{...u,activo:!u.activo});
  const usuariosFiltrados=[...data.usuarios].sort((a,b)=>a.nombre.localeCompare(b.nombre))
    .filter(p=>!busqueda||p.nombre.toLowerCase().includes(busqueda.toLowerCase())||p.dni?.includes(busqueda));
  return(
    <div>
      <div style={{background:"rgba(245,158,11,.08)",border:"1px solid rgba(245,158,11,.2)",borderRadius:10,padding:"12px 16px",fontSize:13,marginBottom:16}}>
        <strong style={{color:"var(--accent)"}}>🔐 Cómo funciona el acceso</strong><br/>
        <span style={{color:"var(--muted)",fontSize:12}}>
          Todos los usuarios ingresan con <strong>DNI + contraseña</strong>. Puedes crear la contraseña tú mismo al crear el usuario, o enviar el link para que el usuario la cree. Acceso inicial del sistema: DNI <strong>00000000</strong> / contraseña <strong>gamatic2024</strong>.
        </span>
      </div>
      <div className="cards">
        <div className="card"><div className="card-label">Personal activo</div><div className="card-value blue">{data.usuarios.filter(u=>u.activo!==false).length}</div><div className="card-sub">{data.usuarios.filter(u=>u.tieneAcceso===false).length} sin acceso al sistema</div></div>
        <div className="card"><div className="card-label">Planilla mensual</div><div className="card-value amber">{fmt(data.usuarios.filter(u=>u.activo!==false).reduce((t,u)=>t+(+u.sueldo||0),0))}</div><div className="card-sub">Solo activos</div></div>
      </div>
      <SearchBar value={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o DNI..." total={data.usuarios.length} filtrado={usuariosFiltrados.length}/>
      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:14}}>
        <button className="btn btn-primary" onClick={()=>{setForm(EF);setEditando(null);setModal(true);}}><Icon name="plus" size={14}/> Crear usuario</button>
      </div>
      {usuariosFiltrados.length===0
        ?<div className="section"><div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Sin usuarios creados.</div></div>
        :usuariosFiltrados.map(u=>(
          <div key={u.id} className="section" style={{marginBottom:12}}>
            <div style={{padding:"14px 16px"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:42,height:42,borderRadius:10,background:"rgba(59,130,246,.12)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>
                    {u.rol==="abastecedor"?"🔧":"🏭"}
                  </div>
                  <div>
                    <div style={{fontSize:15,fontWeight:700}}>{u.nombre}</div>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginTop:3,flexWrap:"wrap"}}>
                      <span style={{fontSize:11,color:"var(--muted)"}}>DNI: <strong>{u.dni}</strong></span>
                      <span className="badge blue">{u.rol}</span>
                      {u.rol==="abastecedor"&&<span className="badge" title="Zonas con acceso">📍 {String(u.zonas||"").trim()?String(u.zonas).split(",").join(" · "):"Todas las zonas"}</span>}
                      <span style={{fontSize:11,color:"var(--muted)"}}>Sueldo: <strong>{u.sueldo>0?fmt(u.sueldo):"sin definir"}</strong></span>
                      {u.telefono&&<span style={{fontSize:11,color:"var(--muted)"}}>📞 {u.telefono}</span>}
                      {u.turno&&<span style={{fontSize:11,color:"var(--muted)"}}>{u.turno}</span>}
                      {u.rolId&&(()=>{const r=(data.roles||[]).find(x=>x.id===u.rolId);return r
                        ?<span title={(r.modulos||[]).length+" módulos"} style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:20,background:"rgba(124,58,237,.12)",color:"#7c3aed"}}>✨ {r.nombre}</span>
                        :<span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:20,background:"rgba(239,68,68,.15)",color:"var(--red)"}}>⚠️ Rol eliminado</span>;})()}
                      <span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:20,background:u.tieneAcceso===false?"rgba(100,116,139,.15)":u.password?"rgba(16,185,129,.15)":"rgba(245,158,11,.15)",color:u.tieneAcceso===false?"var(--muted)":u.password?"var(--green)":"var(--accent)"}}>
                        {u.tieneAcceso===false?"👤 Sin acceso al sistema":u.password?"✅ Con acceso":"⏳ Pendiente registro"}
                      </span>
                      {!u.activo&&<span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:20,background:"rgba(239,68,68,.15)",color:"var(--red)"}}>Inactivo</span>}
                    </div>
                  </div>
                </div>
                <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                  {u.tieneAcceso!==false&&!u.password&&u.token&&(
                    <button onClick={()=>copiarLink(u)}
                      style={{display:"inline-flex",alignItems:"center",gap:5,padding:"6px 12px",borderRadius:8,border:"1px solid var(--accent)",background:"rgba(245,158,11,.08)",color:"var(--accent)",cursor:"pointer",fontSize:12,fontWeight:600}}>
                      {linkCopiado===u.id?"✅ ¡Copiado!":"🔗 Copiar link registro"}
                    </button>
                  )}
                  {u.tieneAcceso!==false&&u.password&&(
                    <button onClick={()=>{if(window.confirm("¿Reiniciar contraseña?"))save("usuarios",u.id,{...u,password:null,token:generarToken()});}}
                      style={{display:"inline-flex",alignItems:"center",gap:5,padding:"6px 12px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--muted)",cursor:"pointer",fontSize:12}}>
                      🔄 Reiniciar contraseña
                    </button>
                  )}
                  <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(u)}><Icon name="edit" size={12}/></button>
                  <button className="btn btn-secondary btn-sm" style={{color:u.activo!==false?"var(--red)":"var(--green)"}} onClick={()=>toggleActivo(u)}>{u.activo!==false?"Desactivar":"Activar"}</button>
                  <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(u)}><Icon name="trash" size={12}/></button>
                </div>
              </div>
            </div>
          </div>
        ))
      }
      {modal&&<div className="modal-overlay"><div className="modal" style={{maxWidth:440}}>
        <ModalHeader titulo={editando?"Editar usuario":"Crear usuario"} subtitulo={editando?"Editando: "+editando.nombre:null} onClose={()=>{setModal(false);setEditando(null);}}/>
        <div className="form-row">
          <div className="form-group"><label>Nombre completo</label><input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} placeholder="Juan Pérez García"/></div>
          <div className="form-group"><label>DNI</label><input value={form.dni} onChange={e=>setForm({...form,dni:e.target.value})} placeholder="12345678" maxLength={8}/></div>
        </div>
        <div style={{display:"flex",gap:8,marginBottom:12}}>
          {[[true,"🔑 Entra al sistema"],[false,"👤 Sin acceso al sistema"]].map(([v,l])=>(
            <button key={l} type="button" className={`btn btn-sm ${form.tieneAcceso===v?"btn-primary":"btn-secondary"}`} onClick={()=>setForm({...form,tieneAcceso:v})}>{l}</button>
          ))}
        </div>
        <div className="form-row">
          <div className="form-group"><label>Teléfono</label><input value={form.telefono} onChange={e=>setForm({...form,telefono:e.target.value})} placeholder="999-888-777"/></div>
          <div className="form-group"><label>Turno</label><select value={form.turno} onChange={e=>setForm({...form,turno:e.target.value})}>{TURNOS.map(t=><option key={t}>{t}</option>)}</select></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Fecha de ingreso</label><input type="date" value={form.fechaIngreso} onChange={e=>setForm({...form,fechaIngreso:e.target.value})}/></div>
          <div className="form-group"><label>Notas (opcional)</label><input value={form.notas} onChange={e=>setForm({...form,notas:e.target.value})}/></div>
        </div>
        {(data.zonas||[]).length>0&&form.rol==="abastecedor"&&<div className="form-group"><label>Zonas con acceso (abastecedor)</label>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{data.zonas.map(z=>{const on=(form.zonas||[]).includes(z.nombre);return(<label key={z.id} style={{display:"inline-flex",alignItems:"center",gap:6,padding:"7px 12px",border:"1px solid "+(on?"var(--accent)":"rgba(245,158,11,.3)"),background:on?"rgba(245,158,11,.12)":"#fff",borderRadius:8,cursor:"pointer",fontSize:13,textTransform:"none",letterSpacing:0,fontWeight:600,color:"var(--text)"}}><input type="checkbox" checked={on} onChange={()=>setForm({...form,zonas:on?form.zonas.filter(x=>x!==z.nombre):[...(form.zonas||[]),z.nombre]})} style={{width:15,height:15}}/>{z.nombre}</label>);})}</div>
          <div style={{fontSize:10,color:"var(--muted)",marginTop:4}}>Si no marcas ninguna, el usuario ve todas las zonas. Si marcas una o más, solo verá esas.</div></div>}
        <div className="form-group"><label>Sueldo mensual (S/)</label><input type="number" step="0.01" min="0" value={form.sueldo} onChange={e=>setForm({...form,sueldo:e.target.value})} placeholder="Ej: 1500.00"/></div>
        <div className="form-group"><label>Rol base</label>
          <select value={form.rol} onChange={e=>{const nb=e.target.value;const r=(data.roles||[]).find(x=>x.id===form.rolId);setForm({...form,rol:nb,rolId:r&&r.rolBase===nb?form.rolId:""});}}>
            <option value="admin">🔐 Administrador</option>
            <option value="abastecedor">🔧 Abastecedor</option>
            <option value="almacenero">🏭 Almacenero</option>
          </select>
        </div>
        {form.tieneAcceso&&<div className="form-group"><label>Rol personalizado (opcional)</label>
          <select value={form.rolId||""} onChange={e=>{const r=(data.roles||[]).find(x=>x.id===e.target.value);setForm({...form,rolId:e.target.value,rol:r?r.rolBase:form.rol});}}>
            <option value="">Sin rol personalizado</option>
            {rolesPers.map(r=><option key={r.id} value={r.id}>✨ {r.nombre} (base: {r.rolBase})</option>)}
          </select>
          <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>
            {rolesPers.length===0
              ?"Aún no hay roles personalizados. Créalos en Administración → Roles y permisos."
              :"Con un rol personalizado el usuario solo ve los módulos de ese rol. El rol base se ajusta solo."}
          </div>
        </div>}
        {!editando&&form.tieneAcceso&&(
          <div style={{background:"var(--surface2)",borderRadius:9,padding:"12px 14px",marginBottom:14,border:"1px solid var(--border)"}}>
            <div style={{fontSize:12,fontWeight:700,marginBottom:10,color:"var(--text)"}}>Método de acceso</div>
            <div style={{display:"flex",gap:8,marginBottom:form.crearPass?10:0}}>
              <button onClick={()=>setForm({...form,crearPass:true})}
                style={{flex:1,padding:"8px",borderRadius:8,border:`2px solid ${form.crearPass?"var(--accent)":"var(--border)"}`,background:form.crearPass?"rgba(245,158,11,.1)":"var(--surface)",cursor:"pointer",fontSize:12,fontWeight:600,color:form.crearPass?"var(--accent)":"var(--muted)"}}>
                🔑 Asignar contraseña yo
              </button>
              <button onClick={()=>setForm({...form,crearPass:false,password:""})}
                style={{flex:1,padding:"8px",borderRadius:8,border:`2px solid ${!form.crearPass?"var(--accent2)":"var(--border)"}`,background:!form.crearPass?"rgba(59,130,246,.1)":"var(--surface)",cursor:"pointer",fontSize:12,fontWeight:600,color:!form.crearPass?"var(--accent2)":"var(--muted)"}}>
                🔗 Enviar link al usuario
              </button>
            </div>
            {form.crearPass&&(
              <div className="form-group" style={{marginBottom:0}}>
                <label>Contraseña para este usuario</label>
                <input type="text" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}
                  placeholder="Ej: juan2024" autoComplete="new-password"/>
              </div>
            )}
          </div>
        )}
        {editando&&form.tieneAcceso&&(
          <div className="form-group">
            <label>Nueva contraseña (dejar vacío para no cambiar)</label>
            <input type="text" value={form.password||""} onChange={e=>setForm({...form,password:e.target.value})}
              placeholder="Nueva contraseña (opcional)" autoComplete="new-password"/>
          </div>
        )}
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button>
          <button className="btn btn-primary" onClick={doSave}
            disabled={!form.nombre||!form.dni||(form.crearPass&&!editando&&!form.password)}>
            {editando?"Guardar cambios":form.crearPass?"Crear usuario":"Crear y generar link"}
          </button>
        </div>
      </div></div>}
      {confirmDel&&<ConfirmDelete texto={"¿Eliminar al usuario "+confirmDel.nombre+"?"} onConfirm={()=>{del("usuarios",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
// MÓDULO: LISTAS DE PRECIOS (Admin)
// Crea listas con precios por producto, asigna a máquinas
// ═══════════════════════════════════════════════════════════════════════════════
function AdminListasPrecios({data,save,del}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [modalAsignar,setModalAsignar]=useState(null); // lista a asignar
  const EF={nombre:"",descripcion:"",precios:{},visible:true};
  const [form,setForm]=useState(EF);

  const doSave=async()=>{
    if(!form.nombre)return;
    if(editando)await save("listasPrecios",editando.id,{...editando,...form});
    else{const id=uid();await save("listasPrecios",id,{id,...form,creadoEn:today()});}
    setModal(false);setForm(EF);setEditando(null);
  };
  const abrirEditar=(l)=>{
    setForm({nombre:l.nombre,descripcion:l.descripcion||"",precios:l.precios||{},visible:l.visible!==false});
    setEditando(l);setModal(true);
  };
  const setPrecio=(prodId,val)=>setForm(f=>({...f,precios:{...f.precios,[prodId]:val}}));
  const toggleVisible=async(l)=>await save("listasPrecios",l.id,{...l,visible:!l.visible});

  // Asignar lista a máquinas
  const getMaqsConLista=(listaId)=>data.maquinas.filter(m=>m.listaPrecios===listaId);
  const asignarAMaquina=async(maqId,listaId)=>{
    const m=data.maquinas.find(x=>x.id===maqId);
    if(m)await save("maquinas",maqId,{...m,listaPrecios:listaId||null});
  };

  const productos=[...data.productos].sort((a,b)=>a.nombre.localeCompare(b.nombre));

  return(
    <div>
      <div style={{background:"rgba(59,130,246,.06)",border:"1px solid rgba(59,130,246,.2)",borderRadius:10,padding:"11px 14px",fontSize:12,marginBottom:16,color:"var(--muted)"}}>
        <strong style={{color:"var(--accent2)"}}>💰 Listas de precios por zona</strong> — Crea una lista para cada tipo de ubicación (Clínicas, Malls, Minas, etc.) con los precios específicos para esa zona. Luego asigna la lista a cada máquina.
      </div>

      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:14}}>
        <button className="btn btn-primary" onClick={()=>{setForm(EF);setEditando(null);setModal(true);}}><Icon name="plus" size={14}/> Nueva lista de precios</button>
      </div>

      {(data.listasPrecios||[]).length===0
        ?<div className="section"><div style={{padding:24,textAlign:"center",color:"var(--muted)"}}>Sin listas creadas. Crea tu primera lista.</div></div>
        :(data.listasPrecios||[]).map(lista=>{
          const maqsAsig=getMaqsConLista(lista.id);
          return(
            <div key={lista.id} className="section" style={{marginBottom:14}}>
              <div style={{padding:"14px 16px"}}>
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
                  <div>
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}>
                      <div style={{fontSize:16,fontWeight:800}}>{lista.nombre}</div>
                      <span style={{fontSize:10,fontWeight:700,padding:"3px 9px",borderRadius:20,background:lista.visible!==false?"rgba(16,185,129,.15)":"rgba(100,116,139,.15)",color:lista.visible!==false?"var(--green)":"var(--muted)"}}>
                        {lista.visible!==false?"✅ Visible abastecedor":"🔒 Oculta"}
                      </span>
                    </div>
                    {lista.descripcion&&<div style={{fontSize:12,color:"var(--muted)"}}>{lista.descripcion}</div>}
                    <div style={{fontSize:11,color:"var(--accent2)",marginTop:4}}>
                      📍 {maqsAsig.length>0?maqsAsig.map(m=>m.nombre).join(", "):"Sin máquinas asignadas"}
                    </div>
                  </div>
                  <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                    <button className="btn btn-secondary btn-sm" onClick={()=>setModalAsignar(lista)}>📍 Asignar máquinas</button>
                    <button className="btn btn-secondary btn-sm" onClick={()=>toggleVisible(lista)}>
                      {lista.visible!==false?"🔒 Ocultar":"✅ Mostrar"}
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(lista)}><Icon name="edit" size={12}/></button>
                    <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(lista)}><Icon name="trash" size={12}/></button>
                  </div>
                </div>

                {/* Preview precios */}
                {productos.filter(p=>lista.precios?.[p.id]).length>0&&(
                  <div style={{marginTop:12,borderTop:"1px solid var(--border)",paddingTop:10}}>
                    <div style={{fontSize:10,fontWeight:700,color:"var(--muted)",textTransform:"uppercase",marginBottom:8}}>Precios personalizados ({productos.filter(p=>lista.precios?.[p.id]).length} productos)</div>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                      {productos.filter(p=>lista.precios?.[p.id]).slice(0,6).map(p=>(
                        <span key={p.id} style={{fontSize:11,padding:"3px 9px",borderRadius:20,background:"rgba(245,158,11,.1)",color:"var(--accent)",fontWeight:600}}>
                          {p.nombre}: S/ {lista.precios[p.id]}
                        </span>
                      ))}
                      {productos.filter(p=>lista.precios?.[p.id]).length>6&&(
                        <span style={{fontSize:11,color:"var(--muted)",padding:"3px 9px"}}>+{productos.filter(p=>lista.precios?.[p.id]).length-6} más</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })
      }

      {/* Modal crear/editar lista */}
      {modal&&<div className="modal-overlay"><div style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:16,padding:"24px 22px",width:"92%",maxWidth:600,maxHeight:"92vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,.12)"}}>
        <ModalHeader titulo={editando?"Editar lista de precios":"Nueva lista de precios"} subtitulo={editando?editando.nombre:null} onClose={()=>{setModal(false);setEditando(null);}}/>
        <div className="form-row">
          <div className="form-group"><label>Nombre de la lista</label>
            <input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} placeholder="Ej: Clínicas, Malls, Minas..."/>
          </div>
          <div className="form-group"><label>Descripción (opcional)</label>
            <input value={form.descripcion} onChange={e=>setForm({...form,descripcion:e.target.value})} placeholder="Ej: Para máquinas en centros de salud"/>
          </div>
        </div>
        <div style={{marginBottom:12}}>
          <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",textTransform:"uppercase",marginBottom:8}}>
            Precios por producto — deja vacío para usar el precio estándar
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:8}}>
            {productos.map(p=>{
              const precioBase=p.precioVenta||(p.costo*(1+(p.margen||0)/100));
              const precioCustom=form.precios?.[p.id]||"";
              return(
                <div key={p.id} style={{background:"var(--surface2)",borderRadius:9,padding:"10px 12px",border:`1px solid ${precioCustom?"var(--accent)":"var(--border)"}`,transition:"border-color .15s"}}>
                  <div style={{fontSize:12,fontWeight:700,marginBottom:6,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.nombre}</div>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <div style={{fontSize:10,color:"var(--muted)",flexShrink:0}}>Base: S/{precioBase.toFixed(2)}</div>
                    <input type="number" step="0.01" value={precioCustom} onChange={e=>setPrecio(p.id,e.target.value)}
                      placeholder={precioBase.toFixed(2)}
                      style={{flex:1,padding:"5px 8px",background:precioCustom?"rgba(245,158,11,.08)":"var(--surface)",border:`1px solid ${precioCustom?"var(--accent)":"var(--border)"}`,borderRadius:6,color:precioCustom?"var(--accent)":"var(--muted)",fontSize:13,fontWeight:700,outline:"none",width:"100%"}}/>
                  </div>
                  {precioCustom&&<div style={{fontSize:9,color:"var(--accent)",marginTop:3}}>
                    Diferencia: {(+precioCustom-precioBase)>0?"+":""}S/{(+precioCustom-precioBase).toFixed(2)}
                  </div>}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14,padding:"9px 12px",background:"var(--surface2)",borderRadius:8}}>
          <input type="checkbox" id="chk-visible" checked={form.visible} onChange={e=>setForm({...form,visible:e.target.checked})} style={{width:16,height:16,cursor:"pointer"}}/>
          <label htmlFor="chk-visible" style={{fontSize:13,cursor:"pointer"}}>Visible para el abastecedor en campo</label>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button>
          <button className="btn btn-primary" onClick={doSave} disabled={!form.nombre}>{editando?"Guardar cambios":"Crear lista"}</button>
        </div>
      </div></div>}

      {/* Modal asignar máquinas */}
      {modalAsignar&&<div className="modal-overlay"><div className="modal" style={{maxWidth:480}}>
        <ModalHeader titulo="Asignar máquinas" subtitulo={`Lista: ${modalAsignar.nombre}`} onClose={()=>setModalAsignar(null)}/>
        <div style={{fontSize:12,color:"var(--muted)",marginBottom:12}}>Selecciona las máquinas que usarán esta lista de precios. Una máquina solo puede tener una lista asignada.</div>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {[...data.maquinas].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(m=>{
            const listaActual=data.listasPrecios?.find(l=>l.id===m.listaPrecios);
            const estaAsignada=m.listaPrecios===modalAsignar.id;
            return(
              <div key={m.id} onClick={()=>asignarAMaquina(m.id,estaAsignada?null:modalAsignar.id)}
                style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 13px",borderRadius:9,cursor:"pointer",border:`2px solid ${estaAsignada?"var(--accent)":"var(--border)"}`,background:estaAsignada?"rgba(245,158,11,.08)":"var(--surface2)",transition:"all .15s"}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div style={{width:18,height:18,borderRadius:5,border:`2px solid ${estaAsignada?"var(--accent)":"var(--border)"}`,background:estaAsignada?"var(--accent)":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    {estaAsignada&&<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>}
                  </div>
                  <div>
                    <div style={{fontSize:13,fontWeight:700}}>{m.nombre}</div>
                    <div style={{fontSize:10,color:"var(--muted)"}}>{m.ubicacion}</div>
                  </div>
                </div>
                {listaActual&&!estaAsignada&&(
                  <span style={{fontSize:10,color:"var(--muted)",padding:"2px 7px",borderRadius:10,background:"var(--surface2)",border:"1px solid var(--border)"}}>
                    Tiene: {listaActual.nombre}
                  </span>
                )}
                {estaAsignada&&<span style={{fontSize:10,fontWeight:700,color:"var(--accent)"}}>✅ Asignada</span>}
              </div>
            );
          })}
        </div>
        <div className="modal-actions">
          <button className="btn btn-primary" onClick={()=>setModalAsignar(null)}>Listo</button>
        </div>
      </div></div>}

      {confirmDel&&<ConfirmDelete texto={`¿Eliminar la lista "${confirmDel.nombre}"? Las máquinas asignadas quedarán sin lista.`} onConfirm={()=>{del("listasPrecios",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MÓDULO: LISTA DE PRECIOS EN CAMPO (Abastecedor)
// Selecciona su máquina y ve la lista asignada
// ═══════════════════════════════════════════════════════════════════════════════
function ListaPreciosCampo({data,maqsFiltro=null}){
  const [maqId,setMaqId]=useState("");
  const [q,setQ]=useState("");
  const norm=(t)=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const productos=[...data.productos].sort((a,b)=>a.nombre.localeCompare(b.nombre));
  const productosVis=q.trim()?productos.filter(p=>norm(p.nombre+" "+(p.proveedor||"")).includes(norm(q.trim()))):productos;

  // Máquinas disponibles (filtradas por asignación del día si aplica)
  const maqsDisp=data.maquinas.filter(m=>m.activa&&(!maqsFiltro||maqsFiltro.includes(m.id)));

  // Auto-seleccionar si solo hay una máquina
  useState(()=>{if(maqsDisp.length===1)setMaqId(maqsDisp[0].id);},[]);

  const maq=data.maquinas.find(m=>m.id===maqId);
  const lista=maq?.listaPrecios?(data.listasPrecios||[]).find(l=>l.id===maq.listaPrecios&&l.visible!==false):null;
  const listaGeneral=null; // sin lista asignada → usa precios base

  const getPrecio=(p)=>{
    if(lista?.precios?.[p.id])return +lista.precios[p.id];
    return p.precioVenta||(p.costo*(1+(p.margen||0)/100));
  };

  return(
    <div>
      {/* Selector de máquina */}
      <div className="section" style={{marginBottom:16}}>
        <div style={{padding:"14px 16px"}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:10}}>Selecciona la máquina</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:8}}>
            {maqsDisp.length===0
              ?<div style={{color:"var(--muted)",fontSize:12}}>Sin máquinas asignadas hoy.</div>
              :maqsDisp.map(m=>{
                const l=(data.listasPrecios||[]).find(x=>x.id===m.listaPrecios&&x.visible!==false);
                return(
                  <div key={m.id} onClick={()=>setMaqId(m.id)}
                    style={{padding:"10px 12px",borderRadius:10,cursor:"pointer",border:`2px solid ${maqId===m.id?"var(--accent)":"var(--border)"}`,background:maqId===m.id?"rgba(245,158,11,.08)":"var(--surface2)",transition:"all .15s"}}>
                    <div style={{fontSize:12,fontWeight:700,marginBottom:3}}>{m.nombre}</div>
                    {m.ubicacion&&<div style={{fontSize:10,color:"var(--muted)"}}>{m.ubicacion}</div>}
                    <div style={{marginTop:5,fontSize:10,fontWeight:600,color:l?"var(--accent)":"var(--muted)"}}>
                      {l?`💰 ${l.nombre}`:"Lista estándar"}
                    </div>
                  </div>
                );
              })
            }
          </div>
        </div>
      </div>

      {/* Lista de precios de la máquina seleccionada */}
      {maqId&&(
        <div className="section">
          <div className="section-header">
            <div>
              <h3>💰 Precios — {maq?.nombre}</h3>
              {lista
                ?<div style={{fontSize:11,color:"var(--accent)",marginTop:2}}>Lista: <strong>{lista.nombre}</strong></div>
                :<div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>Lista estándar</div>
              }
            </div>
          </div>
          <div style={{padding:"0 16px 10px",display:"flex",alignItems:"center",gap:8}}>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="🔍 Buscar producto o proveedor…" style={{flex:1,minWidth:0}}/>
            {q&&<button className="btn btn-secondary btn-sm" onClick={()=>setQ("")}>Limpiar</button>}
          </div>
          {q.trim()&&<div style={{padding:"0 16px 8px",fontSize:11,color:"var(--muted)"}}>{productosVis.length} de {productos.length} productos</div>}
          <div className="table-wrap"><table>
            <thead><tr><th>Producto</th><th>Proveedor</th><th style={{color:"var(--accent)"}}>Precio</th>{lista&&<th style={{color:"var(--muted)"}}>Precio base</th>}</tr></thead>
            <tbody>
              {productosVis.length===0&&<tr><td colSpan={lista?4:3} style={{padding:20,textAlign:"center",color:"var(--muted)"}}>No hay productos que coincidan con «{q}»</td></tr>}
              {productosVis.map(p=>{
                const precio=getPrecio(p);
                const base=p.precioVenta||(p.costo*(1+(p.margen||0)/100));
                const diferente=lista?.precios?.[p.id]&&+lista.precios[p.id]!==base;
                return(
                  <tr key={p.id} style={{background:diferente?"rgba(245,158,11,.04)":"transparent"}}>
                    <td><strong>{p.nombre}</strong>{diferente&&<span style={{marginLeft:6,fontSize:9,padding:"1px 5px",borderRadius:10,background:"rgba(245,158,11,.15)",color:"var(--accent)",fontWeight:700}}>ZONA</span>}</td>
                    <td style={{color:"var(--muted)",fontSize:11}}>{p.proveedor}</td>
                    <td><span style={{fontWeight:800,fontSize:15,color:diferente?"var(--accent)":"var(--text)"}}>S/ {precio.toFixed(2)}</span></td>
                    {lista&&<td style={{color:"var(--muted)",fontSize:11}}>{diferente?`S/ ${base.toFixed(2)}`:"-"}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        </div>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
// MÓDULO: CONTROL DE CAFETERAS
// ═══════════════════════════════════════════════════════════════════════════════
// Lógica:
// El admin registra una cafetera con sus insumos base (café, leche, chocolate, etc.)
// Indica cuántos vasos rinde cada unidad de insumo y el costo de vasos + agua
// El sistema calcula el costo por vaso de cada bebida
//
// Bebidas estándar: Café, Chocolate, Capuchino
// Insumos: Café (gr/vaso), Leche (ml/vaso o sachets), Chocolate (gr/vaso),
//          Vaso (precio unitario), Agua (precio por litro × ml usados)

const BEBIDAS_CAFETERA=[
  {id:"cafe",nombre:"Café",emoji:"☕",color:"#6f4e37"},
  {id:"chocolate",nombre:"Chocolate",emoji:"🍫",color:"#4a1942"},
  {id:"capuchino",nombre:"Capuchino",emoji:"🍵",color:"#c8916e"},
];

// Insumos posibles
const INSUMOS_BASE=[
  {id:"cafe_gr",nombre:"Café",unidad:"gr por vaso",tipo:"por_vaso"},
  {id:"leche_ml",nombre:"Leche",unidad:"ml por vaso",tipo:"por_vaso"},
  {id:"chocolate_gr",nombre:"Chocolate",unidad:"gr por vaso",tipo:"por_vaso"},
  {id:"azucar_gr",nombre:"Azúcar",unidad:"gr por vaso",tipo:"por_vaso"},
  {id:"vaso",nombre:"Vaso desechable",unidad:"precio unitario (S/)",tipo:"fijo"},
  {id:"tapa",nombre:"Tapa / sorbete",unidad:"precio unitario (S/)",tipo:"fijo"},
  {id:"agua_ml",nombre:"Agua",unidad:"ml por vaso",tipo:"agua"},
  {id:"extra1",nombre:"Insumo extra 1",unidad:"S/ por vaso",tipo:"extra"},
  {id:"extra2",nombre:"Insumo extra 2",unidad:"S/ por vaso",tipo:"extra"},
];

function Cafeteras({data,save,del,esAdmin=false}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [tab,setTab]=useState(null); // cafetera seleccionada para ver detalle

  // Form para crear/editar cafetera
  const EF={
    nombre:"",ubicacion:"",
    // Costos base de insumos (precio por unidad)
    costoCafeKg:0,       // S/ por kg de café
    costoLecheLt:0,      // S/ por litro de leche
    costoChocolateKg:0,  // S/ por kg de chocolate
    costoAzucarKg:0,     // S/ por kg de azúcar
    costoAgua1000ml:0,   // S/ por litro de agua
    costoVaso:0,         // S/ por vaso
    costoTapa:0,         // S/ por tapa/sorbete
    costoExtra1:0,costoExtra1Nombre:"",
    costoExtra2:0,costoExtra2Nombre:"",
    // Recetas por bebida: cuánto insumo usa cada vaso
    recetas:{
      cafe:   {cafe_gr:7, leche_ml:0,  chocolate_gr:0, azucar_gr:5,  agua_ml:150},
      chocolate:{cafe_gr:0,leche_ml:150,chocolate_gr:20,azucar_gr:10, agua_ml:50},
      capuchino:{cafe_gr:7,leche_ml:100,chocolate_gr:5, azucar_gr:5,  agua_ml:100},
    },
    margenGanancia:100,  // % sobre el costo del vaso: 100% = vender al doble del costo
  };
  const [form,setForm]=useState(EF);
  const [receta,setReceta]=useState(EF.recetas);

  const setR=(bebida,insumo,val)=>setReceta(r=>({...r,[bebida]:{...r[bebida],[insumo]:+val||0}}));

  // Calcular costo de un vaso de una bebida
  const calcCostoVaso=(f,r,bebida)=>{
    const rec=r[bebida]||{};
    let costo=0;
    // Café: S/kg → S/gr = costoCafeKg/1000 × gr_usados
    costo+=(+f.costoCafeKg||0)/1000*(rec.cafe_gr||0);
    // Leche: S/lt → S/ml = costoLecheLt/1000 × ml_usados
    costo+=(+f.costoLecheLt||0)/1000*(rec.leche_ml||0);
    // Chocolate: S/kg → S/gr
    costo+=(+f.costoChocolateKg||0)/1000*(rec.chocolate_gr||0);
    // Azúcar: S/kg → S/gr
    costo+=(+f.costoAzucarKg||0)/1000*(rec.azucar_gr||0);
    // Agua: S/lt → S/ml
    costo+=(+f.costoAgua1000ml||0)/1000*(rec.agua_ml||0);
    // Vaso + tapa (siempre)
    costo+=(+f.costoVaso||0)+(+f.costoTapa||0);
    // Extras fijos
    costo+=(+f.costoExtra1||0)+(+f.costoExtra2||0);
    return costo;
  };

  const precioSugerido=(costo,margen)=>costo*(1+((margen??100))/100);

  const doSave=async()=>{
    if(!form.nombre)return;
    const obj={...form,recetas:receta,insumosPendientes:false};
    if(editando)await save("cafeteras",editando.id,{...editando,...obj});
    else{const id=uid();await save("cafeteras",id,{id,...obj,creadoEn:today()});}
    setModal(false);setForm(EF);setReceta(EF.recetas);setEditando(null);
  };

  const abrirEditar=(c)=>{
    setForm({...EF,...c});
    setReceta(c.recetas||EF.recetas);
    setEditando(c);setModal(true);
  };

  const cafeteras=data.cafeteras||[];
  const fmtS=(n)=>`S/ ${(+n||0).toFixed(2)}`;

  return(
    <div>
      <div style={{background:"#fffbf0",border:"1px solid rgba(245,158,11,.3)",borderRadius:10,padding:"11px 14px",fontSize:12,marginBottom:16,color:"var(--muted)"}}>
        <strong style={{color:"var(--accent)"}}>☕ Control de cafeteras</strong> — Las cafeteras se registran en Máquinas (tipo Cafetera); aquí cargas los insumos y costos de cada una. El sistema calcula automáticamente el costo real y el precio sugerido de venta por cada bebida.
      </div>


      {cafeteras.length===0
        ?<div className="section"><div style={{padding:32,textAlign:"center",color:"var(--muted)"}}>
            <div style={{fontSize:40,marginBottom:12}}>☕</div>
            <div style={{fontSize:14,fontWeight:700}}>Sin cafeteras registradas</div>
            <div style={{fontSize:12,marginTop:6}}>Las cafeteras se crean en <strong>Máquinas</strong> eligiendo el tipo <strong>Cafetera</strong>.</div>
          </div></div>
        :cafeteras.map(caf=>{
          const isOpen=tab===caf.id;
          return(
            <div key={caf.id} className="section" style={{marginBottom:14}}>
              {/* Header cafetera */}
              <div style={{padding:"14px 16px",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}
                onClick={()=>setTab(isOpen?null:caf.id)}>
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:44,height:44,borderRadius:12,background:"rgba(245,158,11,.1)",border:"2px solid rgba(245,158,11,.3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,flexShrink:0}}>☕</div>
                  <div>
                    <div style={{fontSize:15,fontWeight:800}}>{caf.nombre}{caf.insumosPendientes&&<span className="badge amber" style={{marginLeft:8,fontSize:10}}>⚠️ Falta cargar insumos</span>}</div>
                    {caf.ubicacion&&<div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>📍 {caf.ubicacion}</div>}
                  </div>
                </div>
                {/* Preview costos */}
                <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
                  {BEBIDAS_CAFETERA.map(b=>{
                    const costo=calcCostoVaso(caf,caf.recetas||EF.recetas,b.id);
                    const precio=precioSugerido(costo,caf.margenGanancia);
                    return(
                      <div key={b.id} style={{textAlign:"center",padding:"6px 12px",borderRadius:9,background:"#fffbf0",border:"1px solid rgba(245,158,11,.2)"}}>
                        <div style={{fontSize:16}}>{b.emoji}</div>
                        <div style={{fontSize:10,color:"var(--muted)"}}>{b.nombre}</div>
                        <div style={{fontSize:12,fontWeight:800,color:"var(--accent)"}}>S/ {precio.toFixed(2)}</div>
                        <div style={{fontSize:9,color:"var(--muted)"}}>costo: S/ {costo.toFixed(2)}</div>
                      </div>
                    );
                  })}
                  {esAdmin&&<div style={{display:"flex",gap:6}} onClick={e=>e.stopPropagation()}>
                    <button className={`btn btn-sm ${caf.insumosPendientes?"btn-primary":"btn-secondary"}`} onClick={()=>abrirEditar(caf)}><Icon name="edit" size={12}/>{caf.insumosPendientes&&" Cargar insumos"}</button>
                    {!caf.maquinaId&&<button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(caf)}><Icon name="trash" size={12}/></button>}
                  </div>}
                  <span style={{fontSize:18,color:"var(--muted)",transform:isOpen?"rotate(180deg)":"none",transition:"transform .2s"}}>▾</span>
                </div>
              </div>

              {/* Detalle expandible */}
              {isOpen&&(
                <div style={{borderTop:"1px solid rgba(245,158,11,.2)",padding:"16px"}}>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(300px,1fr))",gap:16}}>
                    {/* Tabla de costos por bebida */}
                    <div>
                      <div style={{fontSize:12,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",marginBottom:10}}>Análisis de costos por vaso</div>
                      <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                        <thead>
                          <tr style={{background:"#fffbf0"}}>
                            <th style={{padding:"7px 10px",textAlign:"left",borderBottom:"1px solid rgba(245,158,11,.2)",color:"var(--muted)",fontSize:10,textTransform:"uppercase"}}>Bebida</th>
                            <th style={{padding:"7px 10px",textAlign:"right",borderBottom:"1px solid rgba(245,158,11,.2)",color:"var(--muted)",fontSize:10}}>Costo</th>
                            <th style={{padding:"7px 10px",textAlign:"right",borderBottom:"1px solid rgba(245,158,11,.2)",color:"var(--accent)",fontSize:10}}>Precio sug.</th>
                            <th style={{padding:"7px 10px",textAlign:"right",borderBottom:"1px solid rgba(245,158,11,.2)",color:"var(--green)",fontSize:10}}>Ganancia</th>
                          </tr>
                        </thead>
                        <tbody>
                          {BEBIDAS_CAFETERA.map(b=>{
                            const rec=caf.recetas||EF.recetas;
                            const costo=calcCostoVaso(caf,rec,b.id);
                            const precio=precioSugerido(costo,caf.margenGanancia);
                            const ganancia=precio-costo;
                            return(
                              <tr key={b.id} style={{borderBottom:"1px solid rgba(245,158,11,.08)"}}>
                                <td style={{padding:"8px 10px"}}><span style={{fontSize:16}}>{b.emoji}</span> {b.nombre}</td>
                                <td style={{padding:"8px 10px",textAlign:"right",color:"var(--muted)"}}>{fmtS(costo)}</td>
                                <td style={{padding:"8px 10px",textAlign:"right",fontWeight:800,color:"var(--accent)",fontSize:14}}>{fmtS(precio)}</td>
                                <td style={{padding:"8px 10px",textAlign:"right",color:"var(--green)",fontWeight:700}}>{fmtS(ganancia)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      <div style={{marginTop:8,padding:"7px 10px",background:"#fffbf0",borderRadius:7,fontSize:11,color:"var(--muted)"}}>
                        Margen configurado: <strong style={{color:"var(--accent)"}}>{caf.margenGanancia??100}%</strong>
                      </div>
                    </div>

                    {/* Desglose de insumos */}
                    <div>
                      <div style={{fontSize:12,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",marginBottom:10}}>Insumos base</div>
                      {[
                        ["☕ Café",`S/ ${caf.costoCafeKg||0}/kg`],
                        ["🥛 Leche",`S/ ${caf.costoLecheLt||0}/lt`],
                        ["🍫 Chocolate",`S/ ${caf.costoChocolateKg||0}/kg`],
                        ["🍬 Azúcar",`S/ ${caf.costoAzucarKg||0}/kg`],
                        ["💧 Agua",`S/ ${caf.costoAgua1000ml||0}/lt`],
                        ["🥤 Vaso",`S/ ${caf.costoVaso||0} c/u`],
                        caf.costoTapa>0&&["🎋 Tapa/sorbete",`S/ ${caf.costoTapa||0} c/u`],
                        caf.costoExtra1>0&&[`✨ ${caf.costoExtra1Nombre||"Extra 1"}`,`S/ ${caf.costoExtra1||0}/vaso`],
                        caf.costoExtra2>0&&[`✨ ${caf.costoExtra2Nombre||"Extra 2"}`,`S/ ${caf.costoExtra2||0}/vaso`],
                      ].filter(Boolean).map(([l,v],i)=>(
                        <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid rgba(245,158,11,.08)",fontSize:12}}>
                          <span>{l}</span><span style={{fontWeight:600,color:"var(--text)"}}>{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recetas */}
                  <div style={{marginTop:16}}>
                    <div style={{fontSize:12,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",marginBottom:10}}>Recetas (ingredientes por vaso)</div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10}}>
                      {BEBIDAS_CAFETERA.map(b=>{
                        const rec=(caf.recetas||EF.recetas)[b.id]||{};
                        const items=[
                          rec.cafe_gr>0&&`☕ ${rec.cafe_gr}gr café`,
                          rec.leche_ml>0&&`🥛 ${rec.leche_ml}ml leche`,
                          rec.chocolate_gr>0&&`🍫 ${rec.chocolate_gr}gr choc.`,
                          rec.azucar_gr>0&&`🍬 ${rec.azucar_gr}gr azúcar`,
                          rec.agua_ml>0&&`💧 ${rec.agua_ml}ml agua`,
                        ].filter(Boolean);
                        return(
                          <div key={b.id} style={{background:"#fffbf0",border:"1px solid rgba(245,158,11,.2)",borderRadius:9,padding:"10px 12px"}}>
                            <div style={{fontSize:18,marginBottom:4}}>{b.emoji} <strong>{b.nombre}</strong></div>
                            {items.map((item,i)=><div key={i} style={{fontSize:11,color:"var(--muted)",marginBottom:2}}>{item}</div>)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })
      }

      {/* Modal crear/editar */}
      {modal&&<div className="modal-overlay"><div style={{background:"#fff",border:"1px solid rgba(245,158,11,.3)",borderRadius:16,padding:"24px 22px",width:"92%",maxWidth:680,maxHeight:"94vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(245,158,11,.15)"}}>
        <ModalHeader titulo={editando?"Editar cafetera":"Nueva cafetera"} subtitulo={editando?editando.nombre:null} onClose={()=>{setModal(false);setEditando(null);}}/>

        {/* Info básica */}
        <div className="form-row">
          <div className="form-group"><label>Nombre de la cafetera</label>
            <input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} placeholder="Ej: Cafetera principal, Cafetera Mall Plaza..."/>
          </div>
          <div className="form-group"><label>Ubicación (opcional)</label>
            <input value={form.ubicacion} onChange={e=>setForm({...form,ubicacion:e.target.value})} placeholder="Ej: Mall Plaza, Clínica San Pablo..."/>
          </div>
        </div>

        {/* Costos de insumos */}
        <div style={{marginBottom:16}}>
          <div style={{fontSize:12,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",marginBottom:10}}>💰 Costos de insumos</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:10}}>
            {[
              ["costoCafeKg","☕ Café (S/ por kg)","Ej: 35"],
              ["costoLecheLt","🥛 Leche (S/ por litro)","Ej: 4.5"],
              ["costoChocolateKg","🍫 Chocolate (S/ por kg)","Ej: 18"],
              ["costoAzucarKg","🍬 Azúcar (S/ por kg)","Ej: 3"],
              ["costoAgua1000ml","💧 Agua (S/ por litro)","Ej: 0.5"],
              ["costoVaso","🥤 Vaso desechable (S/ c/u)","Ej: 0.15"],
              ["costoTapa","🎋 Tapa / sorbete (S/ c/u)","Ej: 0.05"],
            ].map(([key,label,ph])=>(
              <div key={key} style={{background:"#fffbf0",borderRadius:9,padding:"10px 12px",border:"1px solid rgba(245,158,11,.2)"}}>
                <div style={{fontSize:11,fontWeight:600,marginBottom:6,color:"var(--text)"}}>{label}</div>
                <input type="number" step="0.01" min="0" value={form[key]||""} onChange={e=>setForm({...form,[key]:e.target.value})}
                  placeholder={ph}
                  style={{width:"100%",padding:"6px 8px",background:"#fff",border:"1px solid rgba(245,158,11,.3)",borderRadius:6,color:"var(--text)",fontSize:14,fontWeight:700,outline:"none"}}/>
              </div>
            ))}
          </div>
        </div>

        {/* Extras */}
        <div style={{marginBottom:16}}>
          <div style={{fontSize:12,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",marginBottom:10}}>✨ Insumos extra (opcional)</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {[1,2].map(n=>(
              <div key={n} style={{background:"#fffbf0",borderRadius:9,padding:"10px 12px",border:"1px solid rgba(245,158,11,.15)"}}>
                <input value={form[`costoExtra${n}Nombre`]||""} onChange={e=>setForm({...form,[`costoExtra${n}Nombre`]:e.target.value})}
                  placeholder={`Nombre extra ${n} (ej: Canela, Crema...)`}
                  style={{width:"100%",padding:"5px 8px",background:"#fff",border:"1px solid rgba(245,158,11,.2)",borderRadius:6,color:"var(--text)",fontSize:12,outline:"none",marginBottom:6}}/>
                <input type="number" step="0.01" min="0" value={form[`costoExtra${n}`]||""} onChange={e=>setForm({...form,[`costoExtra${n}`]:e.target.value})}
                  placeholder="S/ por vaso"
                  style={{width:"100%",padding:"5px 8px",background:"#fff",border:"1px solid rgba(245,158,11,.2)",borderRadius:6,color:"var(--accent)",fontSize:13,fontWeight:700,outline:"none"}}/>
              </div>
            ))}
          </div>
        </div>

        {/* Recetas por bebida */}
        <div style={{marginBottom:16}}>
          <div style={{fontSize:12,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",marginBottom:10}}>📋 Recetas — ingredientes por vaso</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
            {BEBIDAS_CAFETERA.map(b=>(
              <div key={b.id} style={{background:"#fffbf0",borderRadius:11,padding:"12px",border:"1px solid rgba(245,158,11,.25)"}}>
                <div style={{fontSize:15,fontWeight:800,marginBottom:10}}>{b.emoji} {b.nombre}</div>
                {[
                  ["cafe_gr","☕ Café (gr)","7"],
                  ["leche_ml","🥛 Leche (ml)","0"],
                  ["chocolate_gr","🍫 Chocolate (gr)","0"],
                  ["azucar_gr","🍬 Azúcar (gr)","5"],
                  ["agua_ml","💧 Agua (ml)","150"],
                ].map(([k,l,ph])=>(
                  <div key={k} style={{marginBottom:7}}>
                    <div style={{fontSize:9,color:"var(--muted)",marginBottom:2}}>{l}</div>
                    <input type="number" min="0" value={receta[b.id]?.[k]||""} onChange={e=>setR(b.id,k,e.target.value)}
                      placeholder={ph}
                      style={{width:"100%",padding:"5px 7px",background:"#fff",border:"1px solid rgba(245,158,11,.2)",borderRadius:6,fontSize:13,fontWeight:600,outline:"none",color:"var(--text)"}}/>
                  </div>
                ))}
                {/* Preview costo en tiempo real */}
                {(()=>{
                  const costo=calcCostoVaso(form,receta,b.id);
                  const precio=precioSugerido(costo,form.margenGanancia??100);
                  return costo>0&&(
                    <div style={{marginTop:8,padding:"6px 8px",background:"rgba(245,158,11,.1)",borderRadius:7,textAlign:"center"}}>
                      <div style={{fontSize:9,color:"var(--muted)"}}>Costo: S/ {costo.toFixed(2)}</div>
                      <div style={{fontSize:14,fontWeight:800,color:"var(--accent)"}}>Venta: S/ {precio.toFixed(2)}</div>
                      <div style={{fontSize:10,color:"var(--green)",fontWeight:700}}>Ganancia: S/ {(precio-costo).toFixed(2)} por vaso</div>
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>
        </div>

        {/* Margen */}
        <div className="form-group">
          <label>Ganancia sobre el costo del vaso (%)</label>
          <input type="number" min="0" max="1000" value={form.margenGanancia??100} onChange={e=>setForm({...form,margenGanancia:e.target.value===""?"":+e.target.value})}
            placeholder="100"/>
          <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>100% = el precio de venta es el doble del costo (ganas lo mismo que gastas en insumos). 200% = vendes al triple.</div>
        </div>

        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button>
          <button className="btn btn-primary" onClick={doSave} disabled={!form.nombre}>{editando?"Guardar cambios":"Crear cafetera"}</button>
        </div>
      </div></div>}

      {confirmDel&&<ConfirmDelete texto={`¿Eliminar la cafetera "${confirmDel.nombre}"?`} onConfirm={()=>{del("cafeteras",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
// MÓDULO: VENTAS DE CAFETERAS (Abastecedor registra, Admin visualiza)
// ═══════════════════════════════════════════════════════════════════════════════
function VentasCafeteras({data,save,del,esAdmin=false,sesionUsuario=null,maqsFiltro=null}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [mes,setMes]=useState(mesActual());

  // Form estado
  const EF={
    fecha:today(),
    cafeteraId:"",
    responsable:"",
    cafe:{cantidad:"",ingreso:""},
    chocolate:{cantidad:"",ingreso:""},
    capuchino:{cantidad:"",ingreso:""},
    notas:"",
  };
  const [form,setForm]=useState({...EF,responsable:sesionUsuario?.nombre||""});
  const setBebida=(beb,campo,val)=>setForm(f=>({...f,[beb]:{...f[beb],[campo]:val}}));

  // Cálculos del form en tiempo real
  const totalVasos=(f)=>BEBIDAS_CAFETERA.reduce((s,b)=>s+(+f[b.id]?.cantidad||0),0);
  const totalIngreso=(f)=>BEBIDAS_CAFETERA.reduce((s,b)=>s+(+f[b.id]?.ingreso||0),0);

  // Costo estimado basado en la cafetera seleccionada
  const getCostoEstimado=(f)=>{
    const caf=data.cafeteras?.find(c=>c.id===f.cafeteraId);
    if(!caf)return 0;
    return BEBIDAS_CAFETERA.reduce((s,b)=>{
      const qty=+f[b.id]?.cantidad||0;
      const costoVaso=calcCostoVasoGlobal(caf,b.id);
      return s+qty*costoVaso;
    },0);
  };

  // Función global de costo (igual a la de Cafeteras)
  const calcCostoVasoGlobal=(caf,bebida)=>{
    const EFR={cafe:{cafe_gr:7,leche_ml:0,chocolate_gr:0,azucar_gr:5,agua_ml:150},chocolate:{cafe_gr:0,leche_ml:150,chocolate_gr:20,azucar_gr:10,agua_ml:50},capuchino:{cafe_gr:7,leche_ml:100,chocolate_gr:5,azucar_gr:5,agua_ml:100}};
    const rec=(caf.recetas||EFR)[bebida]||{};
    let costo=0;
    costo+=(+caf.costoCafeKg||0)/1000*(rec.cafe_gr||0);
    costo+=(+caf.costoLecheLt||0)/1000*(rec.leche_ml||0);
    costo+=(+caf.costoChocolateKg||0)/1000*(rec.chocolate_gr||0);
    costo+=(+caf.costoAzucarKg||0)/1000*(rec.azucar_gr||0);
    costo+=(+caf.costoAgua1000ml||0)/1000*(rec.agua_ml||0);
    costo+=(+caf.costoVaso||0)+(+caf.costoTapa||0);
    costo+=(+caf.costoExtra1||0)+(+caf.costoExtra2||0);
    return costo;
  };

  const doSave=async()=>{
    if(!form.cafeteraId)return;
    const id=uid();
    const registro={
      id:editando?.id||id,
      fecha:form.fecha,
      cafeteraId:form.cafeteraId,
      responsable:form.responsable||sesionUsuario?.nombre||"",
      usuarioId:sesionUsuario?.id||null,
      bebidas:{
        cafe:{cantidad:+form.cafe.cantidad||0,ingreso:+form.cafe.ingreso||0},
        chocolate:{cantidad:+form.chocolate.cantidad||0,ingreso:+form.chocolate.ingreso||0},
        capuchino:{cantidad:+form.capuchino.cantidad||0,ingreso:+form.capuchino.ingreso||0},
      },
      totalVasos:totalVasos(form),
      totalIngreso:+totalIngreso(form).toFixed(2),
      costoEstimado:+getCostoEstimado(form).toFixed(2),
      notas:form.notas,
    };
    if(editando) await save("ventasCafeteras",editando.id,registro);
    else await save("ventasCafeteras",id,registro);
    setModal(false);setForm({...EF,responsable:sesionUsuario?.nombre||""});setEditando(null);
  };

  const abrirEditar=(v)=>{
    setForm({
      fecha:v.fecha,cafeteraId:v.cafeteraId,responsable:v.responsable||"",notas:v.notas||"",
      cafe:{cantidad:v.bebidas?.cafe?.cantidad||"",ingreso:v.bebidas?.cafe?.ingreso||""},
      chocolate:{cantidad:v.bebidas?.chocolate?.cantidad||"",ingreso:v.bebidas?.chocolate?.ingreso||""},
      capuchino:{cantidad:v.bebidas?.capuchino?.cantidad||"",ingreso:v.bebidas?.capuchino?.ingreso||""},
    });
    setEditando(v);setModal(true);
  };

  const ventasMes=(data.ventasCafeteras||[]).filter(v=>v.fecha?.startsWith(mes))
    .sort((a,b)=>b.fecha.localeCompare(a.fecha));

  const totalMesVasos=ventasMes.reduce((s,v)=>s+(v.totalVasos||0),0);
  const totalMesIngreso=ventasMes.reduce((s,v)=>s+(v.totalIngreso||0),0);
  const totalMesCosto=ventasMes.reduce((s,v)=>s+(v.costoEstimado||0),0);
  const totalMesGanancia=totalMesIngreso-totalMesCosto;

  const fmtS=(n)=>`S/ ${(+n||0).toFixed(2)}`;

  return(
    <div>
      <MesNav mes={mes} setMes={setMes}/>

      {/* Cards resumen */}
      <div className="cards">
        <div className="card"><div className="card-label">☕ Vasos vendidos</div><div className="card-value amber">{totalMesVasos}</div><div className="card-sub">{ventasMes.length} registros</div></div>
        <div className="card"><div className="card-label">💰 Ingreso total</div><div className="card-value green">{fmtS(totalMesIngreso)}</div></div>
        <div className="card"><div className="card-label">📦 Costo estimado</div><div className="card-value blue">{fmtS(totalMesCosto)}</div></div>
        <div className="card"><div className="card-label">📈 Ganancia estimada</div><div className={`card-value ${totalMesGanancia>=0?"green":"red"}`}>{fmtS(totalMesGanancia)}</div></div>
      </div>

      {/* Detalle por bebida del mes */}
      {ventasMes.length>0&&(()=>{
        const porBebida={};
        BEBIDAS_CAFETERA.forEach(b=>{
          porBebida[b.id]={vasos:0,ingreso:0};
          ventasMes.forEach(v=>{porBebida[b.id].vasos+=(v.bebidas?.[b.id]?.cantidad||0);porBebida[b.id].ingreso+=(v.bebidas?.[b.id]?.ingreso||0);});
        });
        return(
          <div className="section" style={{marginBottom:16}}>
            <div className="section-header"><h3>Resumen por bebida — {nombreMes(mes)}</h3></div>
            <div style={{padding:"12px 16px",display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
              {BEBIDAS_CAFETERA.map(b=>(
                <div key={b.id} style={{background:"#fffbf0",borderRadius:10,padding:"12px",border:"1px solid rgba(245,158,11,.2)",textAlign:"center"}}>
                  <div style={{fontSize:28,marginBottom:4}}>{b.emoji}</div>
                  <div style={{fontWeight:700,fontSize:14,marginBottom:4}}>{b.nombre}</div>
                  <div style={{fontSize:20,fontWeight:800,color:"var(--accent)"}}>{porBebida[b.id].vasos}</div>
                  <div style={{fontSize:10,color:"var(--muted)",marginBottom:4}}>vasos</div>
                  <div style={{fontSize:13,fontWeight:700,color:"var(--green)"}}>{fmtS(porBebida[b.id].ingreso)}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Botón registrar */}
      {!esAdmin&&data.cafeteras?.length>0&&(
        <div style={{marginBottom:14}}>
          <button className="btn btn-primary" onClick={()=>{setForm({...EF,responsable:sesionUsuario?.nombre||""});setEditando(null);setModal(true);}}>
            <Icon name="plus" size={14}/> Registrar ventas del día
          </button>
        </div>
      )}
      {esAdmin&&(
        <div style={{marginBottom:14}}>
          <button className="btn btn-primary" onClick={()=>{setForm({...EF,responsable:sesionUsuario?.nombre||""});setEditando(null);setModal(true);}}>
            <Icon name="plus" size={14}/> Registrar ventas
          </button>
        </div>
      )}

      {/* Lista de registros */}
      {ventasMes.length===0
        ?<div className="section"><div style={{padding:28,textAlign:"center",color:"var(--muted)",fontSize:13}}>
            <div style={{fontSize:36,marginBottom:10}}>☕</div>
            Sin ventas registradas en {nombreMes(mes)}.
          </div></div>
        :ventasMes.map(v=>{
          const caf=data.cafeteras?.find(c=>c.id===v.cafeteraId);
          const ganancia=(v.totalIngreso||0)-(v.costoEstimado||0);
          return(
            <div key={v.id} className="section" style={{marginBottom:12}}>
              <div style={{padding:"14px 16px"}}>
                {/* Header */}
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:10,marginBottom:12}}>
                  <div>
                    <div style={{fontWeight:800,fontSize:15}}>☕ {caf?.nombre||"—"}</div>
                    <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>
                      📅 {v.fecha} · 👤 {v.responsable||"—"}
                    </div>
                    {v.notas&&<div style={{fontSize:11,color:"var(--muted)",fontStyle:"italic",marginTop:2}}>📝 {v.notas}</div>}
                  </div>
                  <div style={{display:"flex",gap:7,alignItems:"center"}}>
                    {(esAdmin||v.usuarioId===sesionUsuario?.id)&&(
                      <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(v)}><Icon name="edit" size={12}/></button>
                    )}
                    {esAdmin&&<button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(v)}><Icon name="trash" size={12}/></button>}
                  </div>
                </div>

                {/* Bebidas */}
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:10,marginBottom:12}}>
                  {BEBIDAS_CAFETERA.map(b=>{
                    const qty=v.bebidas?.[b.id]?.cantidad||0;
                    const ing=v.bebidas?.[b.id]?.ingreso||0;
                    if(!qty&&!ing)return null;
                    return(
                      <div key={b.id} style={{background:"#fffbf0",borderRadius:9,padding:"10px 12px",border:"1px solid rgba(245,158,11,.2)",textAlign:"center"}}>
                        <div style={{fontSize:22}}>{b.emoji}</div>
                        <div style={{fontSize:11,fontWeight:600,marginBottom:4}}>{b.nombre}</div>
                        <div style={{fontSize:18,fontWeight:800,color:"var(--accent)"}}>{qty} <span style={{fontSize:11,fontWeight:400}}>vasos</span></div>
                        <div style={{fontSize:12,fontWeight:700,color:"var(--green)"}}>{fmtS(ing)}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Resumen financiero */}
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
                  {[
                    ["Total vasos",v.totalVasos,"var(--accent)"],
                    ["Ingreso",fmtS(v.totalIngreso),"var(--green)"],
                    ["Costo est.",fmtS(v.costoEstimado),"var(--muted)"],
                    ["Ganancia",fmtS(ganancia),ganancia>=0?"var(--green)":"var(--red)"],
                  ].map(([l,val,col])=>(
                    <div key={l} style={{background:"var(--surface2)",borderRadius:8,padding:"7px 10px",textAlign:"center"}}>
                      <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",marginBottom:2}}>{l}</div>
                      <div style={{fontSize:13,fontWeight:700,color:col}}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })
      }

      {/* Modal registrar ventas */}
      {modal&&<div className="modal-overlay"><div style={{background:"#fff",border:"1px solid rgba(245,158,11,.3)",borderRadius:16,padding:"24px 22px",width:"92%",maxWidth:540,maxHeight:"92vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(245,158,11,.12)"}}>
        <ModalHeader titulo={editando?"Editar registro":"Registrar ventas del día"} subtitulo={editando?`${editando.fecha}`:null} onClose={()=>{setModal(false);setEditando(null);}}/>

        <div className="form-row">
          <div className="form-group"><label>Cafetera</label>
            <select value={form.cafeteraId} onChange={e=>setForm({...form,cafeteraId:e.target.value})}>
              <option value="">Seleccionar...</option>
              {(data.cafeteras||[]).map(c=><option key={c.id} value={c.id}>{c.nombre}{c.ubicacion?` — ${c.ubicacion}`:""}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Fecha</label>
            <input type="date" value={form.fecha} onChange={e=>setForm({...form,fecha:e.target.value})}/>
          </div>
        </div>

        <div className="form-group"><label>Responsable</label>
          <input value={form.responsable} onChange={e=>setForm({...form,responsable:e.target.value})} placeholder="Nombre del abastecedor"/>
        </div>

        {/* Bebidas */}
        <div style={{marginBottom:14}}>
          <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",marginBottom:10}}>Bebidas vendidas hoy</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {BEBIDAS_CAFETERA.map(b=>{
              // Precio sugerido si hay cafetera seleccionada
              const caf=data.cafeteras?.find(c=>c.id===form.cafeteraId);
              const costoVaso=caf?calcCostoVasoGlobal(caf,b.id):0;
              const precioSug=caf?costoVaso*(1+(caf.margenGanancia||50)/100):0;
              const qty=+form[b.id]?.cantidad||0;
              const ingresoAuto=qty*precioSug;
              return(
                <div key={b.id} style={{background:"#fffbf0",borderRadius:10,padding:"12px 14px",border:"1px solid rgba(245,158,11,.2)"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                    <span style={{fontSize:22}}>{b.emoji}</span>
                    <span style={{fontWeight:700,fontSize:14}}>{b.nombre}</span>
                    {precioSug>0&&<span style={{fontSize:10,color:"var(--accent)",marginLeft:"auto"}}>Precio sug: {fmtS(precioSug)}/vaso</span>}
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                    <div className="form-group" style={{marginBottom:0}}>
                      <label>Vasos vendidos</label>
                      <input type="number" min="0" value={form[b.id].cantidad}
                        onChange={e=>{
                          setBebida(b.id,"cantidad",e.target.value);
                          // Auto-calcular ingreso si hay precio sugerido
                          if(precioSug>0&&!form[b.id].ingreso)
                            setBebida(b.id,"ingreso",(+e.target.value*precioSug).toFixed(2));
                        }}
                        placeholder="0"/>
                    </div>
                    <div className="form-group" style={{marginBottom:0}}>
                      <label>Ingreso cobrado (S/)</label>
                      <input type="number" min="0" step="0.01" value={form[b.id].ingreso}
                        onChange={e=>setBebida(b.id,"ingreso",e.target.value)}
                        placeholder={precioSug>0&&qty>0?ingresoAuto.toFixed(2):"0.00"}/>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Totales en tiempo real */}
        {(totalVasos(form)>0||totalIngreso(form)>0)&&(
          <div style={{background:"rgba(245,158,11,.08)",border:"1px solid rgba(245,158,11,.2)",borderRadius:10,padding:"12px 14px",marginBottom:14}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,textAlign:"center"}}>
              <div><div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase"}}>Total vasos</div><div style={{fontSize:18,fontWeight:800,color:"var(--accent)"}}>{totalVasos(form)}</div></div>
              <div><div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase"}}>Ingreso</div><div style={{fontSize:18,fontWeight:800,color:"var(--green)"}}>{fmtS(totalIngreso(form))}</div></div>
              <div><div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase"}}>Ganancia est.</div><div style={{fontSize:18,fontWeight:800,color:"var(--green)"}}>{fmtS(totalIngreso(form)-getCostoEstimado(form))}</div></div>
            </div>
          </div>
        )}

        <div className="form-group"><label>Notas (opcional)</label>
          <input value={form.notas} onChange={e=>setForm({...form,notas:e.target.value})} placeholder="Ej: Se acabó el café a las 3pm..."/>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button>
          <button className="btn btn-primary" onClick={doSave} disabled={!form.cafeteraId}>{editando?"Guardar cambios":"Registrar"}</button>
        </div>
      </div></div>}

      {confirmDel&&<ConfirmDelete texto="¿Eliminar este registro de ventas?" onConfirm={()=>{del("ventasCafeteras",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
// MÓDULO: PLANOGRAMA DEL DÍA (Abastecedor)
// El abastecedor sube foto → Claude interpreta espirales → confirma → guarda
// ═══════════════════════════════════════════════════════════════════════════════
// @@lectura-ia
// ── Lectura de fotos con IA (compartida por «Foto de recarga» y «Fotos por leer») ──
// Llama a la función del servidor. Devuelve {espirales, modelo} o lanza un Error con el motivo claro.
async function llamarLecturaIA(imagenBase64,signal){
  const res=await fetch(`${SUPABASE_URL}/functions/v1/analizar-planograma`,{
    method:"POST",
    headers:{"Content-Type":"application/json","Authorization":`Bearer ${SUPABASE_KEY}`},
    body:JSON.stringify({imagen:imagenBase64,mediaType:"image/jpeg"}),
    signal
  });
  const txt=await res.text();
  let json={};try{json=JSON.parse(txt);}catch(_){/* la respuesta no era JSON */}
  if(!res.ok||json.error){
    const detalle=json.error||json.message||json.msg||(txt?txt.slice(0,200):"");
    throw new Error(
      res.status===504?"El servidor tardó demasiado en responder (504). Intenta de nuevo o registra manualmente."
      :(res.status===401||res.status===403)?"No hay autorización para usar el análisis de fotos (código "+res.status+")."
      :"Error del servidor ("+res.status+")"+(detalle?": "+detalle:""));
  }
  return json; // {success, espirales, modelo}
}

// Descarga una foto guardada y la devuelve en base64
async function descargarBase64(url){
  const resp=await fetch(url);
  if(!resp.ok)throw new Error("la foto no se pudo descargar ("+resp.status+")");
  const bytes=new Uint8Array(await (await resp.blob()).arrayBuffer());
  let bin="";for(let k=0;k<bytes.length;k+=0x8000)bin+=String.fromCharCode.apply(null,bytes.subarray(k,k+0x8000));
  return btoa(bin);
}

// Fotos que se leen en segundo plano (se recuerdan aunque se cambie de pantalla)
const LECTURA_EN_CURSO=new Set();
const LECTURA_INTENTADA=new Set(); // las ya intentadas en esta sesión no se reintentan solas
let LECTURA_COLA_ACTIVA=false;
let LECTURA_AVISO=null; // función que avisa cuando la IA termina de leer una foto
const setLecturaAviso=(fn)=>{LECTURA_AVISO=fn;};
const reiniciarLecturas=()=>{LECTURA_EN_CURSO.clear();LECTURA_INTENTADA.clear();LECTURA_COLA_ACTIVA=false;};

async function leerFotoEnSegundoPlano(f,recargar,avisar){
  LECTURA_EN_CURSO.add(f.id);LECTURA_INTENTADA.add(f.id);
  if(avisar)avisar();
  try{
    const b64=await descargarBase64(f.url);
    const ctrl=new AbortController();
    const corte=setTimeout(()=>ctrl.abort(),125000);
    let json;
    try{json=await llamarLecturaIA(b64,ctrl.signal);}finally{clearTimeout(corte);}
    if(!Array.isArray(json.espirales)||json.espirales.length===0)throw new Error("No se detectaron números de selección en la foto (muy lejos, borrosa o con reflejos).");
    const {error}=await supabase.from("fotos_maquina").update({lectura:json.espirales,lectura_modelo:json.modelo||null,lectura_error:null,lectura_en:new Date().toISOString()}).eq("id",f.id);
    if(error)throw error;
    try{if(LECTURA_AVISO)LECTURA_AVISO(f,json.espirales.length);}catch(_){/* nada */}
  }catch(err){
    const msg=err.name==="AbortError"?"tardó demasiado en responder":(err.message||String(err));
    try{await supabase.from("fotos_maquina").update({lectura_error:msg,lectura_en:new Date().toISOString()}).eq("id",f.id);}catch(_){/* nada */}
  }finally{
    LECTURA_EN_CURSO.delete(f.id);
    try{if(recargar)await recargar();}catch(_){/* nada */}
    if(avisar)avisar();
  }
}

// Lee de una en una las fotos pendientes que aún no tienen lectura (una sola cola a la vez)
async function procesarColaLecturas(fotos,recargar,avisar){
  if(LECTURA_COLA_ACTIVA)return;
  LECTURA_COLA_ACTIVA=true;
  try{
    for(const f of fotos){
      if(f.lectura||f.lecturaError||LECTURA_INTENTADA.has(f.id))continue;
      await leerFotoEnSegundoPlano(f,recargar,avisar);
    }
  }finally{LECTURA_COLA_ACTIVA=false;}
}
// @@fin-lectura-ia

function Planograma({data,save,del,sesionUsuario=null,maqsFiltro=null,maqInicial=null,onMaqInicialUsada=null,recargar=null,fotoInicial=null,onTerminado=null}){
  const [paso,setPaso]=useState(1); // 1=seleccionar máquina, 2=subir foto, 3=confirmar, 4=guardado
  const [maqId,setMaqId]=useState("");
  const [imagen,setImagen]=useState(null); // base64
  const [imagenUrl,setImagenUrl]=useState(null); // preview
  const [analizando,setAnalizando]=useState(false);
  const [mapa,setMapa]=useState([]); // [{espiral, producto, confianza}]
  const [histModal,setHistModal]=useState(false);
  const [zoom,setZoom]=useState(false);
  const [errorAnalisis,setErrorAnalisis]=useState("");
  const [nEsp,setNEsp]=useState(60);
  const [guardandoFoto,setGuardandoFoto]=useState(false);
  const [errorFoto,setErrorFoto]=useState("");
  const [fotoGuardada,setFotoGuardada]=useState(null);
  const [cargandoFoto,setCargandoFoto]=useState(false);
  const modoLeer=!!fotoInicial;                                       // viene de «Fotos por leer»: la foto ya está guardada
  const soloGuardar=!modoLeer&&sesionUsuario?.rol==="abastecedor";    // el abastecedor solo guarda la foto; otro usuario la lee después
  const tieneLectura=modoLeer&&Array.isArray(fotoInicial.lectura)&&fotoInicial.lectura.length>0; // la IA ya la leyó en segundo plano
  // Foto pasada: permite registrar un abastecimiento de otro día (para ponerse al día)
  const [fotoPasada,setFotoPasada]=useState(false);
  const [fechaPasada,setFechaPasada]=useState("");
  const [horaPasada,setHoraPasada]=useState("12:00");
  const momentoFoto=()=>{
    if(!modoLeer&&fotoPasada&&fechaPasada)return{fecha:fechaPasada,hora:(horaPasada||"12:00").slice(0,5)+":00"};
    return ahoraLocal();
  };
  const fechaPasadaInvalida=!modoLeer&&fotoPasada&&(!fechaPasada||fechaPasada>ahoraLocal().fecha);
  const selectorFotoPasada=!modoLeer?(
    <div style={{textAlign:"left",marginBottom:12,background:"rgba(59,130,246,.06)",border:"1px solid rgba(59,130,246,.25)",borderRadius:10,padding:"10px 14px"}}>
      <label style={{display:"flex",alignItems:"center",gap:8,fontSize:13,fontWeight:600,cursor:"pointer"}}>
        <input type="checkbox" checked={fotoPasada} onChange={e=>{setFotoPasada(e.target.checked);if(!e.target.checked){setFechaPasada("");}}}/>
        Es una foto pasada (de otro día)
      </label>
      {fotoPasada&&<div style={{marginTop:12,paddingTop:12,borderTop:"1px dashed rgba(59,130,246,.3)"}}>
        <div className="form-row" style={{marginBottom:0}}>
          <div className="form-group" style={{marginBottom:8}}><label>Fecha del abastecimiento</label><input type="date" value={fechaPasada} max={ahoraLocal().fecha} onChange={e=>setFechaPasada(e.target.value)}/></div>
          <div className="form-group" style={{marginBottom:8}}><label>Hora aproximada</label><input type="time" value={horaPasada} onChange={e=>setHoraPasada(e.target.value)}/></div>
        </div>
        <div style={{fontSize:11,lineHeight:1.4,color:fechaPasadaInvalida?"var(--red)":"var(--muted)"}}>{fechaPasadaInvalida?"⚠️ Elige una fecha que no sea futura.":"Las ventas desde esa fecha y hora se asignarán a estos productos. Si no recuerdas la hora, pon la de la mañana."}</div>
      </div>}
    </div>
  ):null;
  const [segundos,setSegundos]=useState(0);
  useEffect(()=>{
    if(!analizando){setSegundos(0);return;}
    const t=setInterval(()=>setSegundos(s=>s+1),1000);
    return()=>clearInterval(t);
  },[analizando]);

  // Leer una foto ya guardada: se descarga y se deja lista para analizar
  useEffect(()=>{
    if(!fotoInicial)return;
    let vivo=true;
    (async()=>{
      setMaqId(fotoInicial.maquinaId||"");setPaso(2);setMapa([]);setErrorAnalisis("");setCargandoFoto(true);
      try{
        const b64=await descargarBase64(fotoInicial.url);
        if(!vivo)return;
        setImagen(b64);setImagenUrl("data:image/jpeg;base64,"+b64);
        // Si la IA ya la leyó (en segundo plano) y se sabe la máquina: directo a revisar, sin esperar
        if(Array.isArray(fotoInicial.lectura)&&fotoInicial.lectura.length>0&&fotoInicial.maquinaId){setMapa(fotoInicial.lectura);setPaso(3);}
      }catch(e){
        if(vivo)setErrorAnalisis("No se pudo abrir la foto guardada: "+(e.message||e));
      }finally{
        if(vivo)setCargandoFoto(false);
      }
    })();
    return()=>{vivo=false;};
  },[fotoInicial?fotoInicial.id:null]);

  // Si llega desde "Stock por máquina" ya sabemos qué máquina fue: va directo a subir la foto
  useEffect(()=>{
    if(maqInicial){setMaqId(maqInicial);setPaso(2);setImagen(null);setImagenUrl(null);setMapa([]);if(onMaqInicialUsada)onMaqInicialUsada();}
  },[maqInicial]);
  const [confirmDel,setConfirmDel]=useState(null);

  const maqsDisp=(data.maquinas||[]).filter(m=>m.activa&&(!maqsFiltro||maqsFiltro.includes(m.id)));
  const maq=(data.maquinas||[]).find(m=>m.id===maqId);
  const hoy=ahoraLocal().fecha;

  // Historial de planogramas de esta máquina
  const historial=(data.planogramas||[])
    .filter(p=>p.maquinaId===maqId)
    .sort((a,b)=>b.fecha.localeCompare(a.fecha));

  const planHoy=historial.find(p=>p.fecha===hoy);

  // Máquinas que ya recargó hoy (según Stock por máquina) y todavía no tienen foto
  const hoyUtc=today();
  const recargada=(mid)=>(data.stockMaquina||[]).some(r=>r.maquinaId===mid&&(r.fecha===hoy||r.fecha===hoyUtc));
  const sinFotoHoy=(mid)=>!(data.planogramas||[]).some(p=>p.maquinaId===mid&&p.fecha===hoy)&&!(data.fotosMaquina||[]).some(f=>f.maquinaId===mid&&f.fecha===hoy);
  const pendientes=maqsDisp.filter(m=>recargada(m.id)&&sinFotoHoy(m.id));
  const maqsOrdenadas=[...maqsDisp].sort((a,b)=>(pendientes.includes(b)?1:0)-(pendientes.includes(a)?1:0)||(a.nombre||"").localeCompare(b.nombre||""));

  const handleFoto=(e)=>{
    const file=e.target.files[0];
    if(!file)return;
    const reader=new FileReader();
    reader.onload=(ev)=>{
      const img=new Image();
      img.onload=()=>{
        // Reducir la foto (máx 1800px) para que suba rápido desde el celular
        const max=1800;let w=img.width,h=img.height;
        if(Math.max(w,h)>max){const r=max/Math.max(w,h);w=Math.round(w*r);h=Math.round(h*r);}
        const cv=document.createElement('canvas');cv.width=w;cv.height=h;
        cv.getContext('2d').drawImage(img,0,0,w,h);
        const url=cv.toDataURL('image/jpeg',0.85);
        setImagen(url.split(',')[1]);
        setImagenUrl(url);
        setMapa([]);
        setErrorAnalisis("");
        setPaso(2); // se queda en la vista previa, NO salta al siguiente paso
      };
      img.onerror=()=>alert("No se pudo leer la foto. Intenta con otra.");
      img.src=ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value='';
  };

  const analizarFoto=async()=>{
    if(!imagen)return;
    setAnalizando(true);
    setErrorAnalisis("");
    const ctrl=new AbortController();
    const corte=setTimeout(()=>ctrl.abort(),125000); // no esperar más de ~2 minutos
    try{
      const json=await llamarLecturaIA(imagen,ctrl.signal);
      if(!json.espirales||json.espirales.length===0){setErrorAnalisis("No se detectaron números de selección en la foto (muy lejos, borrosa o con reflejos).");return;}
      setMapa(json.espirales);
      setPaso(3);
    }catch(err){
      console.error("Error analizando foto:",err);
      if(!modoLeer&&imagenUrl&&!fechaPasadaInvalida){
        clearTimeout(corte);setAnalizando(false);
        await guardarFoto("La IA no pudo leerla ahora ("+(err.name==="AbortError"?"tardó demasiado":/429|cuota|quota/i.test(err.message||"")?"sin cuota o saturada":/503|demanda/i.test(err.message||"")?"servidor saturado":"error")+"). Se intentará de nuevo en Fotos por leer.");
        return;
      }
      setErrorAnalisis(
        err.name==="AbortError"?"El análisis tardó demasiado (más de 2 minutos). Intenta de nuevo o registra manualmente."
        :err.name==="TypeError"?"No hay conexión con el servidor. Revisa tu internet e intenta de nuevo."
        :(err.message||"error desconocido"));
    }finally{
      clearTimeout(corte);
      setAnalizando(false);
    }
  };

  const buscarCatalogo=(nombre)=>(data.productos||[]).find(p=>(p.nombre||"").trim().toLowerCase()===String(nombre||"").trim().toLowerCase());

  // Guarda la foto en el almacenamiento y la deja registrada para que otro usuario la lea
  const guardarFoto=async(avisoGuardado="")=>{
    if(!imagenUrl||guardandoFoto||fechaPasadaInvalida)return;
    setGuardandoFoto(true);setErrorFoto("");
    let ruta=null,subida=false,insertada=false;
    try{
      const ahora=momentoFoto();
      const id=uid();
      const blob=await (await fetch(imagenUrl)).blob();
      let hash=null;
      try{const buf=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());hash=Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join("");}catch(_){/* sin hash: no se puede comparar */}
      if(hash){
        const {data:ya}=await supabase.from("fotos_maquina").select("fecha,hora,usuario_nombre").eq("hash",hash).limit(1);
        if(ya&&ya.length)throw new Error("DUP|"+ya[0].fecha+" "+String(ya[0].hora||"").slice(0,5)+(ya[0].usuario_nombre?" por "+ya[0].usuario_nombre:""));
      }
      ruta=(maqId||"sin-maquina")+"/"+ahora.fecha+"_"+ahora.hora.replace(/:/g,"")+"_"+String(id).slice(0,8)+".jpg";
      const {error:eSub}=await supabase.storage.from("fotos-maquinas").upload(ruta,blob,{contentType:"image/jpeg",upsert:false});
      if(eSub)throw eSub;
      subida=true;
      const url=supabase.storage.from("fotos-maquinas").getPublicUrl(ruta).data.publicUrl;
      const fila={id,maquinaId:maqId||null,fecha:ahora.fecha,hora:ahora.hora,usuarioId:sesionUsuario?.id||null,usuarioNombre:sesionUsuario?.nombre||"",ruta,url,estado:"pendiente",hash};
      const {error:eIns}=await supabase.from("fotos_maquina").insert(toSnake(fila));
      if(eIns)throw eIns;
      insertada=true;
      setFotoGuardada({...fila,avisoIA:avisoGuardado||""});
      setFotoPasada(false);setFechaPasada("");
      setPaso(5);
      if(recargar){try{await recargar();}catch(_){/* la foto ya quedó guardada */}}
    }catch(err){
      console.error("Error guardando foto:",err);
      if(ruta&&subida&&!insertada)Promise.resolve(supabase.storage.from("fotos-maquinas").remove([ruta])).catch(()=>{}); // no dejar archivos huérfanos
      const dup=String(err.message||"").startsWith("DUP|")||err.code==="23505";
      setErrorFoto(dup?"⛔ Foto repetida: esta misma foto ya fue subida"+(String(err.message||"").startsWith("DUP|")?" el "+String(err.message).slice(4):"")+". No se registró otra vez.":"No se pudo guardar la foto: "+(err.message||JSON.stringify(err))+". Revisa tu internet e intenta de nuevo.");
    }finally{
      setGuardandoFoto(false);
    }
  };

  const guardarPlanograma=async()=>{
    if(!maqId||fechaPasadaInvalida){if(fechaPasadaInvalida)alert("Elige la fecha de la foto pasada.");return;}
    const validas=mapa
      .filter(m=>String(m.espiral).trim()&&String(m.producto).trim())
      .map(m=>{const p=buscarCatalogo(m.producto);return{...m,espiral:String(m.espiral).trim(),producto:String(m.producto).trim(),productoId:p?.id||null};});
    if(validas.length===0){alert("Agrega al menos un número de selección con su producto antes de guardar.");return;}
    const omitidas=mapa.length-validas.length;
    if(omitidas>0&&!window.confirm(omitidas+" espiral(es) sin producto no se guardarán. ¿Continuar?"))return;
    // Si se lee una foto guardada, el abastecimiento es de CUANDO el abastecedor la subió (no de cuando se leyó)
    const ahora=modoLeer?{fecha:fotoInicial.fecha,hora:fotoInicial.hora||"00:00:00"}:momentoFoto();
    const id=uid();
    const fila={
      id,
      maquinaId:maqId,
      maquinaNombre:maq?.nombre||"",
      fecha:ahora.fecha,
      hora:ahora.hora,
      usuarioId:(modoLeer?fotoInicial.usuarioId:sesionUsuario?.id)||null,
      usuarioNombre:(modoLeer?fotoInicial.usuarioNombre:sesionUsuario?.nombre)||"",
      espirales:validas,
      totalEspirales:validas.length,
    };
    if(modoLeer){
      let planInsertado=false;
      try{
        const {error:e1}=await supabase.from("planogramas").insert(toSnake(fila));
        if(e1)throw e1;
        planInsertado=true;
        const {error:e2}=await supabase.from("fotos_maquina").update({estado:"leida",planograma_id:id,maquina_id:maqId,leida_por:sesionUsuario?.nombre||"",leida_en:new Date().toISOString()}).eq("id",fotoInicial.id);
        if(e2)throw e2;
      }catch(err){
        if(planInsertado)await supabase.from("planogramas").delete().eq("id",id); // deshacer para no dejar la lectura a medias
        alert("No se pudo guardar la lectura: "+(err.message||JSON.stringify(err)));
        return;
      }
      if(recargar){try{await recargar();}catch(_){/* ya quedó guardado */}}
    }else{
      await save("planogramas",id,fila);
    }
    setMapa(validas);
    setFotoPasada(false);setFechaPasada("");
    setPaso(4);
  };

  // Edición directa de cada fila (sirve para corregir la IA o para registrar a mano)
  const setItem=(idx,campo,valor)=>{
    setMapa(m=>m.map((it,k)=>k===idx?{...it,[campo]:valor,confianza:it.confianza==="manual"?"manual":"editado"}:it));
  };

  const eliminarItem=(idx)=>{
    setMapa(m=>m.filter((_,k)=>k!==idx));
  };

  const agregarEspiral=()=>{
    setMapa(m=>[...m,{espiral:"",producto:"",confianza:"manual"}]);
  };

  const generarFilas=()=>{
    const n=Math.max(1,Math.min(200,+nEsp||60));
    setMapa(m=>{
      const existentes=new Set(m.map(x=>String(parseInt(x.espiral,10))));
      const nuevas=[];
      for(let k=1;k<=n;k++){
        if(!existentes.has(String(k)))nuevas.push({espiral:String(k).padStart(2,"0"),producto:"",confianza:"manual"});
      }
      return [...m,...nuevas].sort((a,b)=>(parseInt(a.espiral,10)||0)-(parseInt(b.espiral,10)||0));
    });
  };

  const iniciarManual=()=>{setErrorAnalisis("");setPaso(3);};

  const resetear=()=>{
    setPaso(1);setMaqId("");setImagen(null);setImagenUrl(null);setMapa([]);setErrorAnalisis("");setFotoGuardada(null);setErrorFoto("");
  };

  const CONF_COLOR={"alta":"var(--green)","media":"var(--accent)","baja":"var(--red)","editado":"var(--accent2)","manual":"#7c3aed"};
  const CONF_LABEL={"alta":"✅ Clara","media":"⚠️ Dudosa","baja":"❌ Difícil","editado":"✏️ Editado","manual":"➕ Manual"};

  return(
    <div>
      {/* HEADER con pasos */}
      <div style={{background:"linear-gradient(135deg,#111827,#1a2235)",borderRadius:12,padding:"16px 20px",marginBottom:16,border:"1px solid rgba(245,158,11,.3)"}}>
        <div style={{fontSize:13,fontWeight:800,color:"#f59e0b",marginBottom:10}}>📸 Foto de recarga de máquina</div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {["Seleccionar máquina","Subir foto","Confirmar mapa","Guardado"].map((lbl,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:4}}>
              <div style={{width:22,height:22,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,
                background:paso>i+1?"var(--green)":paso===i+1?"var(--accent)":"rgba(255,255,255,.1)",
                color:paso>=i+1?"#000":"#64748b"}}>
                {paso>i+1?"✓":i+1}
              </div>
              <span style={{fontSize:11,color:paso===i+1?"#f59e0b":paso>i+1?"#10b981":"#64748b",fontWeight:paso===i+1?700:400}}>{lbl}</span>
              {i<3&&<span style={{color:"#374151",fontSize:10}}>→</span>}
            </div>
          ))}
        </div>
      </div>

      {/* PASO 1: Seleccionar máquina */}
      {paso===1&&(
        <div className="section">
          <div className="section-header"><h3>1. ¿Qué máquina recargaste?</h3></div>
          <div style={{padding:"14px 16px"}}>
            {pendientes.length>0&&(
              <div style={{background:"rgba(245,158,11,.1)",border:"1px solid rgba(245,158,11,.4)",borderRadius:10,padding:"10px 14px",marginBottom:12,fontSize:13}}>
                📸 <strong>Recargaste hoy {pendientes.length} máquina{pendientes.length!==1?"s":""} y falta la foto:</strong> {pendientes.map(m=>m.nombre).join(", ")}
              </div>
            )}
            {maqsDisp.length===0
              ?<div style={{textAlign:"center",color:"var(--muted)",padding:24}}>Sin máquinas asignadas hoy. Pide al administrador que te asigne máquinas en <strong>Horario semanal</strong>.</div>
              :<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:10}}>
                {maqsOrdenadas.map(m=>{
                  const planHoyM=(data.planogramas||[]).find(p=>p.maquinaId===m.id&&p.fecha===hoy);
                  const recargadaM=recargada(m.id);
                  const fotoPendM=(data.fotosMaquina||[]).find(f=>f.maquinaId===m.id&&f.fecha===hoy&&f.estado==="pendiente");
                  return(
                    <div key={m.id} onClick={()=>{setMaqId(m.id);setPaso(2);}}
                      style={{padding:"14px",borderRadius:10,cursor:"pointer",border:`2px solid ${(maqId===m.id||(recargadaM&&!planHoyM))?"var(--accent)":"var(--border)"}`,
                        background:maqId===m.id?"rgba(245,158,11,.08)":"var(--surface2)",transition:"all .15s"}}>
                      <div style={{fontWeight:700,fontSize:14,marginBottom:4}}>{m.nombre}</div>
                      {m.ubicacion&&<div style={{fontSize:11,color:"var(--muted)"}}>📍 {m.ubicacion}</div>}
                      <div style={{marginTop:8,fontSize:10,fontWeight:700,
                        color:planHoyM?"var(--green)":(fotoPendM||recargadaM)?"var(--accent)":"var(--muted)"}}>
                        {planHoyM?`✅ Foto de hoy registrada (${planHoyM.totalEspirales} selecciones)`:fotoPendM?"📷 Foto guardada · pendiente de leer":recargadaM?"🔄 Recargada hoy · falta la foto":"⏳ Sin recarga registrada hoy"}
                      </div>
                    </div>
                  );
                })}
              </div>
            }
            <div style={{textAlign:"center",marginTop:14}}>
              <button className="btn btn-secondary btn-sm" onClick={()=>{setMaqId("");setPaso(2);}}>📷 Subir la foto sin elegir la máquina</button>
              <div style={{fontSize:10,color:"var(--muted)",marginTop:4}}>Quien lea la foto después le asignará la máquina.</div>
            </div>
          </div>
        </div>
      )}

      {/* PASO 2: Subir foto */}
      {paso===2&&(
        <div>
          <div className="section" style={{marginBottom:12}}>
            <div className="section-header">
              <h3>📸 {maq?.nombre||"Foto sin máquina asignada"}</h3>
              {modoLeer
                ?<button className="btn btn-secondary btn-sm" onClick={()=>onTerminado&&onTerminado()}>← Volver a la lista</button>
                :<button className="btn btn-secondary btn-sm" onClick={()=>setPaso(1)}>← Cambiar máquina</button>}
            </div>
            <div style={{padding:"20px 16px"}}>
              {/* Si ya hay planograma de hoy */}
              {planHoy&&!modoLeer&&(
                <div style={{background:"rgba(16,185,129,.08)",border:"1px solid rgba(16,185,129,.25)",borderRadius:10,padding:"12px 14px",marginBottom:14,fontSize:13}}>
                  <strong style={{color:"var(--green)"}}>✅ Ya tienes planograma de hoy</strong>
                  <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>
                    Registrado a las {planHoy.fecha} por {planHoy.usuarioNombre||"—"} · {planHoy.totalEspirales} espirales
                  </div>
                  <div style={{display:"flex",gap:8,marginTop:10}}>
                    <button className="btn btn-secondary btn-sm" onClick={()=>setHistModal(true)}>Ver planograma</button>
                    <button className="btn btn-primary btn-sm" onClick={()=>{}}>Actualizar con nueva foto</button>
                  </div>
                </div>
              )}

              <div style={{border:"2px dashed rgba(245,158,11,.4)",borderRadius:12,padding:"32px 20px",textAlign:"center",background:"#fffbf0",display:(imagenUrl||modoLeer)?"none":"block"}}>
                <div style={{fontSize:48,marginBottom:12}}>📸</div>
                <div style={{fontSize:14,fontWeight:700,marginBottom:6}}>Toma o sube una foto del frente de la máquina</div>
                <div style={{fontSize:12,color:"var(--muted)",marginBottom:16}}>
                  Asegúrate que se vean claramente los números de espiral y los productos.<br/>
                  {soloGuardar?"Se guarda al instante y el administrador la lee después.":"La foto se analizará automáticamente."}
                </div>
                <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap"}}>
                  <label style={{display:"inline-block",padding:"10px 22px",background:"var(--accent)",borderRadius:10,cursor:"pointer",fontWeight:700,fontSize:14,color:"#000"}}>
                    📷 Tomar foto
                    <input type="file" accept="image/*" capture="environment" onChange={handleFoto} style={{display:"none"}}/>
                  </label>
                  <label style={{display:"inline-block",padding:"10px 22px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:10,cursor:"pointer",fontWeight:700,fontSize:14,color:"var(--text)"}}>
                    🖼️ Elegir de la galería
                    <input type="file" accept="image/*" onChange={handleFoto} style={{display:"none"}}/>
                  </label>
                </div>
                <div style={{fontSize:11,color:"var(--muted)",marginTop:10}}>
                  Formatos: JPG, PNG, HEIC · Recomendado: foto vertical completa de la máquina
                </div>
              </div>
              {!imagenUrl&&!cargandoFoto&&<div style={{textAlign:"center",marginTop:12}}><button className="btn btn-secondary btn-sm" onClick={iniciarManual}>✍️ Prefiero registrarlo manualmente (sin foto)</button></div>}
            </div>
          </div>

          {/* Historial de esta máquina */}
          {historial.length>0&&(
            <div className="section">
              <div className="section-header"><h3>Historial de planogramas — {maq?.nombre}</h3></div>
              <div style={{padding:"10px 16px"}}>
                {historial.slice(0,5).map(p=>(
                  <div key={p.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid rgba(245,158,11,.1)"}}>
                    <div>
                      <div style={{fontSize:13,fontWeight:600}}>{p.fecha===hoy?"📅 Hoy":p.fecha}{p.hora?" · "+p.hora.slice(0,5):""}</div>
                      <div style={{fontSize:11,color:"var(--muted)"}}>{p.totalEspirales} espirales · {p.usuarioNombre||"—"}</div>
                    </div>
                    <div style={{display:"flex",gap:6}}>
                      <button className="btn btn-secondary btn-sm" onClick={()=>{setMapa(p.espirales||[]);setPaso(3);}}>Ver/editar</button>
                      <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(p)}><Icon name="trash" size={11}/></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {paso===2&&errorAnalisis&&!analizando&&(
        <div style={{background:"rgba(239,68,68,.07)",border:"1px solid rgba(239,68,68,.3)",borderRadius:10,padding:"14px 16px",marginTop:12}}>
          <div style={{fontWeight:800,color:"var(--red)",marginBottom:4}}>⚠️ No se pudo leer la foto automáticamente</div>
          <div style={{fontSize:12,color:"var(--muted)",marginBottom:12,wordBreak:"break-word"}}>{errorAnalisis}</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {imagen&&<button className="btn btn-secondary" onClick={analizarFoto}>🔄 Reintentar</button>}
            <button className="btn btn-primary" onClick={iniciarManual}>✍️ Registrar manualmente</button>
          </div>
        </div>
      )}

      {paso===2&&cargandoFoto&&(
        <div className="section" style={{marginTop:12}}><div style={{padding:24,textAlign:"center",color:"var(--muted)"}}>⏳ Cargando la foto guardada...</div></div>
      )}

      {/* Vista previa de la foto antes de analizar */}
      {paso===2&&imagenUrl&&!analizando&&(
        <div className="section" style={{marginTop:12}}>
          <div className="section-header"><h3>👀 Vista previa — {maq?.nombre||"sin máquina asignada"}</h3></div>
          <div style={{padding:"14px 16px",textAlign:"center"}}>
            <div style={{background:"rgba(245,158,11,.08)",border:"1px solid rgba(245,158,11,.3)",borderRadius:10,padding:"10px 14px",marginBottom:12,fontSize:12,textAlign:"left"}}>
              Revisa que se vean <strong>claramente los números de selección</strong> y los productos. Si hay reflejos, está borrosa o cortada, {modoLeer?"si no se lee bien, vuelve a la lista y descártala.":(soloGuardar?"toma otra foto antes de guardar.":"toma otra foto antes de analizar.")}
            </div>
            <img src={imagenUrl} alt="Máquina" onClick={()=>setZoom(true)} style={{maxWidth:"100%",maxHeight:480,borderRadius:10,marginBottom:8,cursor:"zoom-in",border:"1px solid rgba(245,158,11,.3)"}}/>
            <div style={{fontSize:11,color:"var(--muted)",marginBottom:12}}>Toca la foto para verla en grande</div>
            {errorFoto&&<div style={{background:"rgba(239,68,68,.07)",border:"1px solid rgba(239,68,68,.3)",borderRadius:10,padding:"10px 14px",marginBottom:12,fontSize:12,color:"var(--red)",textAlign:"left"}}>⚠️ {errorFoto}</div>}
            {!maqId&&!soloGuardar&&(
              <div style={{textAlign:"left",marginBottom:12}}>
                <label style={{fontSize:11,fontWeight:700,color:"var(--muted)",textTransform:"uppercase"}}>¿De qué máquina es esta foto?</label>
                <select value={maqId} onChange={e=>setMaqId(e.target.value)} style={{width:"100%",padding:"9px 12px",border:"1px solid rgba(245,158,11,.4)",borderRadius:8,fontSize:14,marginTop:4,background:"#fff"}}>
                  <option value="">Selecciona la máquina...</option>
                  {[...(data.maquinas||[])].filter(m=>m.activa).sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||"")).map(m=><option key={m.id} value={m.id}>{String(m.nombre||"").trim()}{m.ubicacion?" — "+m.ubicacion:""}</option>)}
                </select>
              </div>
            )}
            {selectorFotoPasada}
            <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
              {!modoLeer&&(
                <>
                  <label className="btn btn-secondary" style={{flex:1,justifyContent:"center",cursor:"pointer",minWidth:140}}>
                    🔄 Tomar otra foto
                    <input type="file" accept="image/*" capture="environment" onChange={handleFoto} style={{display:"none"}}/>
                  </label>
                  <label className="btn btn-secondary" style={{flex:1,justifyContent:"center",cursor:"pointer",minWidth:140}}>
                    🖼️ Elegir de la galería
                    <input type="file" accept="image/*" onChange={handleFoto} style={{display:"none"}}/>
                  </label>
                </>
              )}
              {soloGuardar
                ?<button className="btn btn-primary" onClick={()=>guardarFoto()} disabled={guardandoFoto||fechaPasadaInvalida} style={{flex:2,justifyContent:"center",padding:12,fontSize:14,minWidth:200}}>{guardandoFoto?"⏳ Guardando...":"💾 Guardar foto"}</button>
                :<>
                  {tieneLectura
                    ?<>
                      <button className="btn btn-primary" onClick={()=>{setMapa(fotoInicial.lectura);setPaso(3);}} disabled={!maqId} style={{flex:2,justifyContent:"center",padding:12,fontSize:14,minWidth:200}}>📖 Ver la lectura ({fotoInicial.lectura.length} selecciones)</button>
                      <button className="btn btn-secondary" onClick={analizarFoto} disabled={!maqId} style={{flex:1,justifyContent:"center",minWidth:140}}>🔄 Leer de nuevo</button>
                    </>
                    :<button className="btn btn-primary" onClick={analizarFoto} disabled={!maqId||fechaPasadaInvalida} style={{flex:2,justifyContent:"center",padding:12,fontSize:14,minWidth:200}}>✅ Se ve bien — Analizar</button>}
                  {!modoLeer&&<button className="btn btn-secondary" onClick={()=>guardarFoto()} disabled={guardandoFoto||fechaPasadaInvalida} style={{flex:1,justifyContent:"center",minWidth:160}}>{guardandoFoto?"⏳ Guardando...":"💾 Guardar para leer después"}</button>}
                </>}
            </div>
            {!soloGuardar&&!maqId&&<div style={{fontSize:11,color:"var(--muted)",marginTop:8}}>{tieneLectura?"Elige la máquina para ver la lectura.":"Elige la máquina para poder analizar la foto."}</div>}
          </div>
        </div>
      )}

      {zoom&&imagenUrl&&(
        <div onClick={()=>setZoom(false)} style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:"rgba(0,0,0,.92)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:10,cursor:"zoom-out"}}>
          <img src={imagenUrl} alt="Máquina" style={{maxWidth:"100%",maxHeight:"100%",objectFit:"contain"}}/>
          <div style={{position:"absolute",top:14,right:18,color:"#fff",fontSize:13}}>✕ Cerrar</div>
        </div>
      )}

      {/* Analizando */}
      {analizando&&(
        <div className="section" style={{marginTop:12}}>
          <div style={{padding:32,textAlign:"center"}}>
            <div style={{fontSize:40,marginBottom:12,animation:"spin 1s linear infinite"}}>🔍</div>
            <div style={{fontSize:14,fontWeight:700,color:"var(--accent)",marginBottom:6}}>Analizando la foto... {segundos} s</div>
            <div style={{fontSize:12,color:"var(--muted)"}}>Identificando los productos de cada número. Normalmente tarda entre 10 y 40 segundos; no cierres esta pantalla.</div>
          </div>
        </div>
      )}

      {/* PASO 3: Confirmar mapa */}
      {paso===3&&(
        <div>
          {selectorFotoPasada}
          <datalist id="prod-catalogo">{(data.productos||[]).map(p=><option key={p.id} value={p.nombre}/>)}</datalist>
          {imagenUrl&&(
            <div className="section" style={{marginBottom:12}}>
              <div className="section-header"><h3>📸 Foto de referencia — {maq?.nombre}</h3></div>
              <div style={{padding:"10px 14px",textAlign:"center"}}>
                <img src={imagenUrl} alt="Máquina" onClick={()=>setZoom(true)} style={{maxWidth:"100%",maxHeight:300,borderRadius:10,cursor:"zoom-in"}}/>
              </div>
            </div>
          )}

          <div className="section">
            <div className="section-header">
              <h3>✏️ Confirma o corrige el mapa ({mapa.length} espirales)</h3>
              <div style={{display:"flex",gap:6}}>
                <button className="btn btn-secondary btn-sm" onClick={agregarEspiral}>+ Agregar</button>
                <button className="btn btn-secondary btn-sm" onClick={()=>{setImagen(null);setImagenUrl(null);setMapa([]);setPaso(2);}}>↺ Nueva foto</button>
              </div>
            </div>

            <div style={{padding:"8px 14px",display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",borderBottom:"1px solid rgba(245,158,11,.1)",background:"#fffbf0",fontSize:12}}>
              <span>Generar filas del 1 al</span>
              <input type="number" min="1" max="200" value={nEsp} onChange={e=>setNEsp(e.target.value)} style={{width:64,padding:"4px 6px",border:"1px solid rgba(245,158,11,.3)",borderRadius:6,fontSize:12,outline:"none"}}/>
              <button className="btn btn-secondary btn-sm" onClick={generarFilas}>⚡ Generar</button>
              <span style={{color:"var(--muted)"}}>y elige el producto de tu catálogo en cada número</span>
            </div>

            {/* Leyenda */}
            <div style={{padding:"8px 14px",display:"flex",gap:12,flexWrap:"wrap",borderBottom:"1px solid rgba(245,158,11,.1)",fontSize:11}}>
              {Object.entries(CONF_LABEL).map(([k,v])=>(
                <span key={k} style={{color:CONF_COLOR[k],fontWeight:600}}>{v}</span>
              ))}
            </div>

            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                <thead>
                  <tr style={{background:"#fffbf0"}}>
                    <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Espiral</th>
                    <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Producto detectado</th>
                    <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Confianza</th>
                    <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {mapa.length===0&&<tr><td colSpan={4} style={{padding:20,textAlign:"center",color:"var(--muted)"}}>Sin espirales todavía. Usa "Generar" o "+ Agregar" para empezar.</td></tr>}
                  {mapa.map((item,idx)=>{
                    const enCat=item.producto?buscarCatalogo(item.producto):null;
                    return(
                      <tr key={idx} style={{borderBottom:"1px solid rgba(245,158,11,.08)",background:item.confianza==="baja"?"rgba(239,68,68,.03)":"transparent"}}>
                        <td style={{padding:"6px 10px",width:80}}>
                          <input value={item.espiral} onChange={e=>setItem(idx,"espiral",e.target.value)} style={{width:64,padding:"5px 7px",border:"1px solid rgba(245,158,11,.3)",borderRadius:6,fontSize:13,fontWeight:700,outline:"none"}}/>
                        </td>
                        <td style={{padding:"6px 10px"}}>
                          <input list="prod-catalogo" value={item.producto} onChange={e=>setItem(idx,"producto",e.target.value)} placeholder="Escribe o elige un producto..." style={{width:"100%",minWidth:180,padding:"5px 8px",border:"1px solid "+(enCat?"rgba(16,185,129,.5)":"rgba(245,158,11,.3)"),borderRadius:6,fontSize:12,outline:"none"}}/>
                          {item.producto&&<div style={{fontSize:10,marginTop:2,color:enCat?"var(--green)":"var(--muted)"}}>{enCat?"✓ En tu catálogo":"No está en el catálogo (se guardará solo con el nombre)"}</div>}
                        </td>
                        <td style={{padding:"6px 10px"}}><span style={{fontSize:10,fontWeight:700,color:CONF_COLOR[item.confianza]||"var(--muted)"}}>{CONF_LABEL[item.confianza]||item.confianza}</span></td>
                        <td style={{padding:"6px 10px"}}><button className="btn btn-danger btn-sm" onClick={()=>eliminarItem(idx)}>✕</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{padding:"14px 16px",display:"flex",gap:10,justifyContent:"space-between",alignItems:"center",borderTop:"1px solid rgba(245,158,11,.15)"}}>
              <div style={{fontSize:12,color:"var(--muted)"}}>
                {mapa.filter(m=>m.confianza==="baja").length>0&&
                  <span style={{color:"var(--red)"}}>⚠️ {mapa.filter(m=>m.confianza==="baja").length} espiral(es) con baja confianza — revisa antes de guardar</span>}
                {mapa.some(m=>!String(m.producto).trim())&&<span style={{color:"var(--accent)",marginLeft:8}}>ℹ️ {mapa.filter(m=>!String(m.producto).trim()).length} espiral(es) sin producto no se guardarán</span>}
              </div>
              <div style={{display:"flex",gap:8}}>
                <button className="btn btn-secondary" onClick={()=>setPaso(2)}>← Volver</button>
                <button className="btn btn-primary" onClick={guardarPlanograma}>
                  💾 Guardar planograma ({mapa.filter(m=>String(m.espiral).trim()&&String(m.producto).trim()).length} con producto)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PASO 4: Guardado */}
      {paso===4&&(
        <div className="section">
          <div style={{padding:40,textAlign:"center"}}>
            <div style={{fontSize:60,marginBottom:16}}>✅</div>
            <div style={{fontSize:18,fontWeight:800,color:"var(--green)",marginBottom:8}}>{modoLeer?"¡Foto leída y registrada!":"¡Planograma guardado!"}</div>
            <div style={{fontSize:13,color:"var(--muted)",marginBottom:24}}>
              {maq?.nombre} · {hoy} · {mapa.length} espirales registrados
            </div>
            <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap"}}>
              {modoLeer
                ?<button className="btn btn-primary" onClick={()=>onTerminado&&onTerminado()}>← Volver a las fotos por leer</button>
                :<button className="btn btn-primary" onClick={resetear}>📸 Registrar otra máquina</button>}
              <button className="btn btn-secondary" onClick={()=>{setPaso(3);}}>Ver planograma guardado</button>
            </div>
          </div>
        </div>
      )}

      {/* PASO 5: Foto guardada (la leerá otro usuario) */}
      {paso===5&&fotoGuardada&&(
        <div className="section">
          <div style={{padding:40,textAlign:"center"}}>
            <div style={{fontSize:60,marginBottom:16}}>📷</div>
            <div style={{fontSize:18,fontWeight:800,color:"var(--green)",marginBottom:8}}>¡Foto guardada!</div>
            <div style={{fontSize:13,color:"var(--muted)",marginBottom:6}}>{String(((data.maquinas||[]).find(m=>m.id===fotoGuardada.maquinaId)||{}).nombre||"Sin máquina asignada").trim()} · {fotoGuardada.fecha} · {String(fotoGuardada.hora||"").slice(0,5)}</div>
            <div style={{fontSize:12,color:"var(--muted)",marginBottom:24}}>{fotoGuardada.avisoIA?<b>{fotoGuardada.avisoIA} </b>:null}Quedó registrada y no se puede subir dos veces. Se leerá después para identificar los productos de cada número; cuando la IA la lea, saldrá un aviso para que la revises.</div>
            <button className="btn btn-primary" onClick={resetear}>📸 Subir la foto de otra máquina</button>
          </div>
        </div>
      )}

      {/* Modal historial detalle */}
      {histModal&&planHoy&&(
        <div className="modal-overlay"><div className="modal" style={{maxWidth:500}}>
          <ModalHeader titulo={`Planograma de hoy — ${maq?.nombre}`} subtitulo={`${planHoy.fecha} · ${planHoy.usuarioNombre}`} onClose={()=>setHistModal(false)}/>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr style={{background:"#fffbf0"}}>
                <th style={{padding:"7px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Espiral</th>
                <th style={{padding:"7px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Producto</th>
                <th style={{padding:"7px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Confianza</th>
              </tr></thead>
              <tbody>
                {(planHoy.espirales||[]).map((item,i)=>(
                  <tr key={i} style={{borderBottom:"1px solid rgba(245,158,11,.08)"}}>
                    <td style={{padding:"7px 12px",fontWeight:700}}>{item.espiral}</td>
                    <td style={{padding:"7px 12px"}}>{item.producto}</td>
                    <td style={{padding:"7px 12px"}}><span style={{fontSize:10,color:CONF_COLOR[item.confianza]||"var(--muted)",fontWeight:700}}>{CONF_LABEL[item.confianza]||item.confianza}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="modal-actions"><button className="btn btn-primary" onClick={()=>setHistModal(false)}>Cerrar</button></div>
        </div></div>
      )}

      {confirmDel&&<ConfirmDelete texto={`¿Eliminar el planograma del ${confirmDel.fecha}?`} onConfirm={async()=>{await del("planogramas",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
// MÓDULO: VENTAS ATENTO (Admin)
// Admin sube CSV → cruza con planograma del abastecedor → registra ventas
// ═══════════════════════════════════════════════════════════════════════════════
// Comercios (columna "Comercio" del CSV de Atento) que ya se importaron para cada máquina. Ojo: no es el mismo código que "Comercio Atento" de Máquinas.
function comerciosImportados(data,maquinaId){
  return new Set((data.ventasAtento||[]).filter(v=>v.maquinaId===maquinaId&&v.comercio).map(v=>String(v.comercio).trim()));
}
function maquinaDeComercio(data,comercio,exceptoId=null){
  const c=String(comercio||'').trim();if(!c)return null;
  return (data.maquinas||[]).find(m=>m.id!==exceptoId&&(comerciosImportados(data,m.id).has(c)||String(m.comercioAtento||'').trim()===c))||null;
}
function VentasAtento({data,save,del,sesionUsuario=null,recargar=null}){
  const [paso,setPaso]=useState(1); // 1=config, 2=preview, 3=guardado
  const [maqId,setMaqId]=useState("");
  const [csvData,setCsvData]=useState(null); // transacciones parseadas
  const [posMovido,setPosMovido]=useState(false); // el POS (comercio) se movió a esta máquina
  const [corteMovido,setCorteMovido]=useState(""); // fecha desde la que el POS es de esta máquina
  const [cruce,setCruce]=useState(null);     // resultado del cruce
  const [mes,setMes]=useState(mesActual());
  const [detalleMod,setDetalleMod]=useState(null); // venta a ver en detalle
  const [confirmDel,setConfirmDel]=useState(null);
  const [guardando,setGuardando]=useState(false);
  const [errorCruce,setErrorCruce]=useState("");
  const [avisoMaq,setAvisoMaq]=useState(false);

  const maq=(data.maquinas||[]).find(m=>m.id===maqId);

  // Historial de importaciones de esta máquina
  const historial=(data.ventasAtento||[])
    .filter(v=>(!maqId||v.maquinaId===maqId)&&v.fecha?.startsWith(mes))
    .sort((a,b)=>b.fecha?.localeCompare(a.fecha));

  // Normalizadores: "Cod. Selección" / "Cod Sel" / "cod_sel" => misma columna
  const norm=(s)=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const normEsp=(x)=>{const s=String(x||'').trim();return /^\d+$/.test(s)?String(parseInt(s,10)):s;};
  const ALIAS={fecha:'Fecha',status:'Status',estado:'Status',valor:'Valor',importe:'Valor',codsel:'Cod Sel',codseleccion:'Cod Sel',codigoseleccion:'Cod Sel',seleccion:'Cod Sel',periferico:'Periferico',tecnologia:'Tecnologia',comercio:'Comercio',numatento:'Num Atento'};

  // ── Parsear CSV de Atento ──────────────────────────────────────────────────
  const parsearCSV=(texto)=>{
    const lineas=texto.split(/\r?\n/).filter(l=>l.trim());
    if(lineas.length<2)return[];
    const sep=lineas[0].includes(';')?';':',';
    const headers=lineas[0].split(sep).map(h=>h.trim().replace(/^"|"$/g,''));
    return lineas.slice(1).map(linea=>{
      const cols=linea.split(sep).map(c=>c.trim().replace(/^"|"$/g,''));
      const obj={};
      headers.forEach((h,i)=>{obj[h]=cols[i]||'';const a=ALIAS[norm(h)];if(a&&obj[a]===undefined)obj[a]=cols[i]||'';});
      return obj;
    }).filter(r=>r['Fecha']);
  };

  const getMetodo=(per,tec)=>{
    per=(per||'').trim(); tec=(tec||'').trim();
    if(per==='Efectivo')return'Efectivo';
    if(per==='Tarjeta'&&tec==='QR')return'Yape/QR';
    if(per==='Tarjeta')return'Tarjeta';
    return per;
  };

  const handleCSV=(e)=>{
    const file=e.target.files[0];
    if(!file)return;
    // Detectar comercio del nombre del archivo o parsear después
    const reader=new FileReader();
    reader.onload=(ev)=>{
      const texto=(ev.target.result||'').replace(/^\uFEFF/,'');
      const rows=parsearCSV(texto);
      if(rows.length===0){alert("No se pudieron leer datos del CSV. Verifica el formato.");return;}
      if(rows[0]&&rows[0]['Cod Sel']===undefined){alert("No encontré la columna Cod. Selección en el CSV.\n\nColumnas detectadas: "+Object.keys(rows[0]).join(", "));return;}

      // Detectar comercio
      const comercio=rows[0]?.['Comercio']||rows[0]?.['comercio']||'';
      // Auto-detectar máquina por comercio
      let maqUsar=maqId;
      if(comercio&&!maqUsar){
        const maqDetectada=maquinaDeComercio(data,comercio)||(data.maquinas||[]).find(m=>m.nombre?.includes(comercio));
        if(maqDetectada){maqUsar=maqDetectada.id;setMaqId(maqDetectada.id);}
      }

      // Procesar transacciones
      const formato=detectarFormatoFecha(rows);
      const transacciones=rows.map(r=>({
        fechaRaw:r['Fecha']||r['fecha']||'',
        fecha:parseFechaCSV(r['Fecha']||r['fecha'],formato),
        hora:(r['Fecha']||r['fecha']||'').split(' ')[1]||'',
        status:(r['Status']||r['status']||'').trim(),
        valor:parseFloat((r['Valor']||r['valor']||'0').replace(',','.'))||0,
        espiral:normEsp(r['Cod Sel']||r['cod_sel']||''),
        pago:getMetodo(r['Periferico']||r['periferico']||'',r['Tecnologia']||r['tecnologia']||''),
        tecnologia:(r['Tecnologia']||r['tecnologia']||'').trim(),
        comercio:String(r['Comercio']||r['comercio']||comercio||'').trim(),
        numAtento:r['Num Atento']||r['num_atento']||'',
        num:(/^\d+$/.test(String(r['Num Atento']||'').trim())?parseInt(String(r['Num Atento']).trim(),10):null),
      }));

      const csvPayload={transacciones,comercio,totalRows:rows.length,formato};
      setCsvData(csvPayload);
      setPaso(2);
      // Si ya hay máquina seleccionada, hacer cruce inmediato
      if(maqUsar) setTimeout(()=>cruzarConPlanogramaFn(csvPayload,maqUsar),100);
    };
    reader.readAsText(file,'UTF-8');
  };

  // Fechas del CSV: "13-10-2026", "1/11/2026", con o sin ceros. Devuelve AAAA-MM-DD
  const parseFechaCSV=(raw,formato)=>{
    const txt=String(raw||'').trim().split(' ')[0];
    const dp=txt.split(/[-/]/);
    if(dp.length!==3)return txt;
    let y,m,d;
    if(dp[0].length===4){y=dp[0];m=dp[1];d=dp[2];}
    else if(formato==='mdy'){m=dp[0];d=dp[1];y=dp[2];}
    else{d=dp[0];m=dp[1];y=dp[2];}
    return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  };
  // Detecta si el archivo viene Día/Mes/Año o Mes/Día/Año
  const detectarFormatoFecha=(filas)=>{
    const partes=filas.map(r=>String(r['Fecha']||'').trim().split(' ')[0].split(/[-/]/)).filter(p=>p.length===3&&p[0].length<=2);
    if(!partes.length)return 'dmy';
    if(partes.some(p=>+p[0]>12))return 'dmy';
    if(partes.some(p=>+p[1]>12))return 'mdy';
    // Ambiguo: se elige la lectura cuya fecha más reciente no sea futura y esté más cerca de hoy
    const hoyL=ahoraLocal().fecha;
    const maxDe=(f)=>partes.map(p=>f==='mdy'?p[2]+'-'+p[0].padStart(2,'0')+'-'+p[1].padStart(2,'0'):p[2]+'-'+p[1].padStart(2,'0')+'-'+p[0].padStart(2,'0')).sort().pop();
    const a=maxDe('dmy'),b=maxDe('mdy');
    const okA=a<=hoyL,okB=b<=hoyL;
    if(okA&&!okB)return 'dmy';
    if(okB&&!okA)return 'mdy';
    return a>=b?'dmy':'mdy';
  };
  const cambiarFormatoFecha=(fmt)=>{
    if(!csvData)return;
    const trans=csvData.transacciones.map(t=>({...t,fecha:parseFechaCSV(t.fechaRaw,fmt)}));
    setCsvData({...csvData,transacciones:trans,formato:fmt});
  };

  // ── Cruzar CSV con planograma ─────────────────────────────────────────────
  const cruzarConPlanograma=()=>cruzarConPlanogramaFn(null,null);
  const cruzarCore=(csvDataParam,maqIdParam)=>{
    const csvD=csvDataParam||csvData;
    const mqId=maqIdParam||maqId;
    if(!csvD||!mqId)return;
    // Si el POS se movió de otra máquina, solo cuentan las ventas desde la fecha del cambio
    const todas=(posMovido&&corteMovido)?csvD.transacciones.filter(t=>!t.fecha||String(t.fecha)>=corteMovido):csvD.transacciones;
    const tsOf=(t)=>t.fecha+' '+(t.hora||'00:00:00');
    const esVacio=(txt)=>!txt||/^(vac[ií]o|no visible)$/i.test(String(txt).trim());

    // 1) Ventas ya importadas antes (por número de venta de Atento): se omiten para no duplicar
    const previas=(data.ventasAtento||[]).filter(v=>v.maquinaId===mqId&&v.numDesde!=null&&v.numHasta!=null);
    // La numeración de Atento es por terminal (comercio): si la máquina cambió de terminal, los números vuelven a empezar.
    // Por eso un número solo cuenta como «ya importado» si fue del mismo comercio.
    const mismoComercio=(v,t)=>!v.comercio||!t.comercio||String(v.comercio).trim()===String(t.comercio).trim();
    const comCsv=[...new Set(csvD.transacciones.map(t=>String(t.comercio||'').trim()).filter(Boolean))];
    const previasC=previas.filter(v=>!v.comercio||!comCsv.length||comCsv.includes(String(v.comercio).trim()));
    const yaImportada=(t)=>t.num!=null&&previas.some(v=>mismoComercio(v,t)&&t.num>=v.numDesde&&t.num<=v.numHasta);
    const nuevas=todas.filter(t=>!yaImportada(t));
    const nums=nuevas.map(t=>t.num).filter(n=>n!=null);
    const numDesde=nums.length?Math.min(...nums):null;
    const numHasta=nums.length?Math.max(...nums):null;
    const ultimoPrevio=previasC.length?Math.max(...previasC.map(v=>v.numHasta)):null;
    const previoHasta=previas.map(v=>v.hasta).filter(Boolean).sort().pop()||null; // hasta qué fecha y hora ya había ventas importadas
    const sinNum=todas.filter(t=>t.num==null).length;
    // Seguridad: el archivo debe ser de la máquina elegida (comercio Atento) y de una sola máquina
    const comerciosCsv=[...new Set(todas.map(t=>String(t.comercio||'').trim()).filter(Boolean))];
    const maqSel=(data.maquinas||[]).find(m=>m.id===mqId);
    const propios=new Set([...comerciosImportados(data,mqId),String(maqSel?.comercioAtento||'').trim()].filter(Boolean));
    // Solo se bloquea si el archivo es de OTRA máquina conocida; si es un comercio nuevo se avisa pero se permite
    const otraMaquina=comerciosCsv.length===1&&!propios.has(comerciosCsv[0])?maquinaDeComercio(data,comerciosCsv[0],mqId):null;
    const comercioErrado=!!otraMaquina;
    const impPropios=comerciosImportados(data,mqId);
    const comercioNuevo=!comercioErrado&&comerciosCsv.length===1&&impPropios.size>0&&!impPropios.has(comerciosCsv[0]);
    const variasMaquinas=comerciosCsv.length>1;
    // Por fecha: cuántas ventas trae el archivo y cuántas son realmente nuevas
    const pfMap={};
    todas.forEach(t=>{const f=(pfMap[t.fecha]=pfMap[t.fecha]||{fecha:t.fecha,enArchivo:0,nuevas:0});f.enArchivo++;});
    nuevas.forEach(t=>{pfMap[t.fecha].nuevas++;});
    const porFecha=Object.values(pfMap).sort((a,b)=>a.fecha.localeCompare(b.fecha));
    const salto=(numDesde!=null&&ultimoPrevio!=null&&numDesde>ultimoPrevio+1)?{desde:ultimoPrevio+1,hasta:numDesde-1}:null;

    const ac=nuevas.filter(t=>t.status==='ACEPTADA');
    const errs=nuevas.filter(t=>t.status.includes('ERROR'));
    const cans=nuevas.filter(t=>t.status.includes('CANCELADA'));
    const fechas=[...new Set(ac.map(t=>t.fecha))].sort();
    const tsTodos=nuevas.map(tsOf).sort();
    const desde=tsTodos.length?tsTodos[0]:null;
    const hasta=tsTodos.length?tsTodos[tsTodos.length-1]:null;

    // 2) Cada foto de abastecimiento es un planograma con fecha y hora: abre un ciclo que dura hasta la siguiente foto
    const planStart=(p)=>(p.fecha||'')+' '+(p.hora||'00:00:00');
    const plans=(data.planogramas||[]).filter(p=>p.maquinaId===mqId).sort((a,b)=>planStart(a).localeCompare(planStart(b)));
    const planDe=(ts)=>{let r=null;for(const p of plans){if(planStart(p)<=ts)r=p;else break;}return r;};
    const planFin=(p)=>{const k=plans.indexOf(p);return k>=0&&k<plans.length-1?planStart(plans[k+1]):null;};

    // 3) Cada venta se asigna al producto que había en esa selección EN ESE MOMENTO
    const filas={};
    const items=[];
    ac.forEach(t=>{
      const p=planDe(tsOf(t));
      const it=p?(p.espirales||[]).find(e=>normEsp(e.espiral)===t.espiral):null;
      const producto=(it&&!esVacio(it.producto))?it.producto:null;
      const productoId=producto?(it.productoId||null):null;
      const key=(p?p.id:'sin')+'|'+t.espiral;
      if(!filas[key])filas[key]={key,espiral:t.espiral,producto,productoId,planId:p?p.id:null,planFecha:p?planStart(p).slice(0,16):null,qty:0,ingreso:0,ef:0,yape:0,tarj:0};
      const f=filas[key];
      f.qty++;f.ingreso+=t.valor;
      if(t.pago==='Efectivo')f.ef++;
      else if(t.pago==='Yape/QR')f.yape++;
      else f.tarj++;
      items.push({fecha:t.fecha,espiral:t.espiral,producto,productoId,planId:p?p.id:null,valor:t.valor});
    });
    const ventasPorProducto=Object.values(filas).sort((a,b)=>b.qty-a.qty);
    const conProducto=ventasPorProducto.filter(v=>v.producto);
    const sinProducto=ventasPorProducto.filter(v=>!v.producto);

    // 4) Ranking por producto (junta todos los ciclos y espirales del producto)
    const porProd={};
    ventasPorProducto.forEach(f=>{
      const k=f.producto?(f.productoId||String(f.producto).trim().toLowerCase()):'esp:'+f.espiral;
      if(!porProd[k])porProd[k]={producto:f.producto||('Sin identificar (Cod. '+f.espiral+')'),productoId:f.productoId,espirales:[],qty:0,ingreso:0};
      const r=porProd[k];
      r.qty+=f.qty;r.ingreso+=f.ingreso;
      if(!r.espirales.includes(f.espiral))r.espirales.push(f.espiral);
    });
    const ranking=Object.values(porProd).sort((a,b)=>b.qty-a.qty);

    // 5) Ciclos que toca este CSV
    const ciclosMap={};
    ac.forEach(t=>{
      const p=planDe(tsOf(t));const k=p?p.id:'sin';
      if(!ciclosMap[k])ciclosMap[k]={plan:p,ventas:0,ingreso:0,sinProducto:0};
      ciclosMap[k].ventas++;ciclosMap[k].ingreso+=t.valor;
    });
    items.forEach(it=>{if(!it.producto){const k=it.planId||'sin';if(ciclosMap[k])ciclosMap[k].sinProducto++;}});
    plans.forEach(p=>{
      const ini=planStart(p),fin=planFin(p);
      if(desde&&hasta&&ini<=hasta&&(!fin||fin>desde)&&!ciclosMap[p.id])ciclosMap[p.id]={plan:p,ventas:0,ingreso:0,sinProducto:0};
    });
    const ciclos=Object.values(ciclosMap)
      .map(cy=>({...cy,inicio:cy.plan?planStart(cy.plan):null,fin:cy.plan?planFin(cy.plan):null}))
      .sort((a,b)=>String(a.inicio||'').localeCompare(String(b.inicio||'')));

    // 6) Selecciones del planograma que no vendieron nada en lo importado
    const sinVentas=[];
    ciclos.forEach(cy=>{
      if(!cy.plan)return;
      (cy.plan.espirales||[]).forEach(e=>{
        if(esVacio(e.producto))return;
        const sp=normEsp(e.espiral);
        if(!filas[cy.plan.id+'|'+sp])sinVentas.push({espiral:sp,producto:e.producto,planInicio:cy.inicio});
      });
    });

    const totalIng=ac.reduce((s,t)=>s+t.valor,0);
    const ef=ac.filter(t=>t.pago==='Efectivo');
    const yape=ac.filter(t=>t.pago==='Yape/QR');
    const tarj=ac.filter(t=>t.pago==='Tarjeta');
    const planUsado=plans.length?(hasta?planDe(hasta):plans[plans.length-1]):null;

    setCruce({
      ventasPorProducto,conProducto,sinProducto,ranking,ciclos,sinVentas,items,nuevas,
      omitidas:todas.length-nuevas.length,nuevasTotal:nuevas.length,totalCsv:todas.length,
      salto,numDesde,numHasta,desde,hasta,previoHasta,sinNum,porFecha,comerciosCsv,comercioErrado,otraMaquina,variasMaquinas,comercioNuevo,
      totalVentas:ac.length,totalIng,
      totalCanceladas:cans.length,totalErrores:errs.length,
      ef:ef.length,yape:yape.length,tarj:tarj.length,
      ingEf:ef.reduce((s,t)=>s+t.valor,0),
      ingYape:yape.reduce((s,t)=>s+t.valor,0),
      ingTarj:tarj.reduce((s,t)=>s+t.valor,0),
      fechas,comercio:csvD.comercio,
      planUsado,sinPlan:plans.length===0,errores:errs,
    });
  };

  const cruzarConPlanogramaFn=(a,b)=>{try{setErrorCruce('');cruzarCore(a,b);}catch(e){console.error('Error cruce:',e);setErrorCruce(e.message||'Error procesando el CSV');}};

  // Ejecutar cruce cuando hay datos y máquina
  useEffect(()=>{setPosMovido(false);setCorteMovido("");},[csvData,maqId]);
  useEffect(()=>{if(csvData&&maqId)cruzarConPlanograma();},[csvData,maqId,posMovido,corteMovido]);

  // ── Guardar en Supabase ───────────────────────────────────────────────────
  const guardarVentas=async()=>{
    if(!cruce||!maqId)return;
    if((cruce.comercioErrado&&!posMovido)||cruce.variasMaquinas){alert("Este archivo no corresponde a la máquina elegida. Sube un archivo por máquina y elige la máquina correcta.");return;}
    if(cruce.nuevasTotal===0){alert("Todas las ventas de este CSV ya fueron importadas antes"+(cruce.previoHasta?" (ya tienes ventas hasta el "+String(cruce.previoHasta).slice(0,16)+")":"")+". No hay nada nuevo que guardar.");return;}
    if(cruce.salto&&!window.confirm("Faltan las ventas #"+cruce.salto.desde+" a #"+cruce.salto.hasta+" de esta máquina (entre lo último importado y este CSV).\n\nLo ideal es subir primero el CSV que las incluya. ¿Guardar de todos modos?"))return;
    if(cruce.fechas.some(f=>f>ahoraLocal().fecha)&&!window.confirm("Hay ventas con fecha futura. Revisa el formato de fecha del CSV (Día/Mes o Mes/Día).\n\n¿Guardar de todos modos?"))return;
    setGuardando(true);
    try{
      const id=uid();
      const registro={
        id,
        maquinaId:maqId,
        maquinaNombre:maq?.nombre||"",
        fecha:cruce.fechas[0]||today(),
        comercio:cruce.comercio,
        usuarioId:sesionUsuario?.id||null,
        usuarioNombre:sesionUsuario?.nombre||"",
        planogramaId:cruce.planUsado?.id||null,
        totalVentas:cruce.totalVentas,
        totalIngreso:+cruce.totalIng.toFixed(2),
        totalCanceladas:cruce.totalCanceladas,
        totalErrores:cruce.totalErrores,
        pagoEfectivo:cruce.ef,pagoYape:cruce.yape,pagoTarjeta:cruce.tarj,
        ingresoEfectivo:+cruce.ingEf.toFixed(2),
        ingresoYape:+cruce.ingYape.toFixed(2),
        ingresoTarjeta:+cruce.ingTarj.toFixed(2),
        transacciones:cruce.nuevas,
        ventasPorProducto:cruce.ventasPorProducto,
        numDesde:cruce.numDesde,numHasta:cruce.numHasta,
        desde:cruce.desde,hasta:cruce.hasta,
      };

      // Ventas del módulo Ventas: una fila por día + selección + producto del ciclo
      const agg={};
      cruce.items.forEach(it=>{
        const k=[it.fecha,it.espiral,it.planId||'',it.producto||''].join('|');
        if(!agg[k])agg[k]={...it,qty:0,ingreso:0};
        agg[k].qty++;agg[k].ingreso+=it.valor;
      });
      const filas=Object.values(agg).map(v=>{
        const porId=v.productoId&&(data.productos||[]).find(p=>p.id===v.productoId);
        const porNombre=v.producto&&(data.productos||[]).find(p=>(p.nombre||'').trim().toLowerCase()===String(v.producto).trim().toLowerCase());
        return{
          id:uid(),fecha:v.fecha,maquinaId:maqId,
          productoId:(porId||porNombre)?(porId||porNombre).id:null,
          productoNombre:v.producto||('Espiral '+v.espiral),
          espiral:v.espiral,cantidad:v.qty,ingreso:+v.ingreso.toFixed(2),
          origen:"atento",ventasAtentoId:id,
        };
      });

      const {error:e1}=await supabase.from('ventas_atento').insert(toSnake(registro));
      if(e1)throw e1;
      if(filas.length){
        const {error:e2}=await supabase.from('ventas').insert(filas.map(f=>toSnake(f)));
        if(e2){await supabase.from('ventas_atento').delete().eq('id',id);throw e2;}
      }
      const resumen=cruce.nuevasTotal+" ventas nuevas de "+(maq?.nombre||"la máquina")+" · "+fmtS(cruce.totalIng)+"\n"+String(cruce.desde).slice(0,16)+" → "+String(cruce.hasta).slice(0,16)+(cruce.omitidas>0?"\n"+cruce.omitidas+" repetidas se omitieron":"");
      notificar("Ventas guardadas\n"+resumen);
      if(recargar)await recargar();
      setPaso(3);
    }catch(err){
      console.error("Error guardando:",err);
      alert("No se pudo guardar: "+(err.message||JSON.stringify(err)));
    }finally{
      setGuardando(false);
    }
  };

  const fmtTs=(s)=>s?String(s).slice(0,16).replace(" "," · "):"—";
  const fmtS=(n)=>`S/ ${(+n||0).toFixed(2)}`;
  const pct=(a,b)=>b?`${Math.round(a/b*100)}%`:'0%';

  // Estado de cada máquina con Atento: ¿tiene foto de su último abastecimiento y ventas al día?
  const estadoMaquinas=(data.maquinas||[]).filter(m=>m.activa&&m.comercioAtento).map(m=>{
    const iniP=(p)=>(p.fecha||'')+' '+(p.hora||'00:00:00');
    const plans=(data.planogramas||[]).filter(p=>p.maquinaId===m.id).sort((a,b)=>iniP(a).localeCompare(iniP(b)));
    const ultPlan=plans.length?plans[plans.length-1]:null;
    const ultImp=(data.ventasAtento||[]).filter(v=>v.maquinaId===m.id&&v.hasta).sort((a,b)=>String(b.hasta).localeCompare(String(a.hasta)))[0]||null;
    const ultStock=(data.stockMaquina||[]).filter(s=>s.maquinaId===m.id&&s.fecha).map(s=>s.fecha).sort().pop()||null;
    const pend=(data.fotosMaquina||[]).filter(f=>f.maquinaId===m.id&&f.estado==="pendiente").length;
    let estado="",color="var(--green)";
    if(pend>0){estado="🔍 "+pend+" foto"+(pend!==1?"s":"")+" por leer";color="var(--accent)";}
    else if(!ultPlan){estado="📸 Sin planograma";color="var(--red)";}
    else if(ultStock&&ultStock>ultPlan.fecha){estado="⚠️ Abastecimiento del "+ultStock+" sin foto";color="var(--red)";}
    else if(!ultImp){estado="⏳ Sin ventas importadas";color="var(--accent)";}
    else if(String(ultImp.hasta)<iniP(ultPlan)){estado="⏳ Importa ventas: faltan las del ciclo anterior";color="var(--accent)";}
    else{estado="✅ Al día hasta "+fmtTs(ultImp.hasta);color="var(--green)";}
    return{m,ultPlan,ultImp,estado,color,iniP:ultPlan?iniP(ultPlan):null};
  });

  // Resumen del mes: totales, medios de pago y ranking de productos (según las importaciones del mes)
  const resumenMes=(()=>{
    const porProd={};
    let ventas=0,ingreso=0,ef=0,yape=0,tarj=0;
    historial.forEach(h=>{
      ventas+=h.totalVentas||0;ingreso+=+h.totalIngreso||0;
      ef+=h.pagoEfectivo||0;yape+=h.pagoYape||0;tarj+=h.pagoTarjeta||0;
      (h.ventasPorProducto||[]).forEach(f=>{
        const k=f.producto?String(f.producto).trim().toLowerCase():(h.maquinaId+'|'+f.espiral);
        if(!porProd[k])porProd[k]={producto:f.producto||((h.maquinaNombre||'').trim()+' · Cod. '+f.espiral),qty:0,ingreso:0};
        porProd[k].qty+=f.qty||0;porProd[k].ingreso+=f.ingreso||0;
      });
    });
    return{ventas,ingreso,ef,yape,tarj,ranking:Object.values(porProd).sort((a,b)=>b.qty-a.qty)};
  })();

  return(
    <div>
      {/* HEADER pasos */}
      <div style={{background:"linear-gradient(135deg,#111827,#1a2235)",borderRadius:12,padding:"16px 20px",marginBottom:16,border:"1px solid rgba(245,158,11,.3)"}}>
        <div style={{fontSize:13,fontWeight:800,color:"#f59e0b",marginBottom:10}}>📊 Ventas Atento — Importar CSV</div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {["Configurar","Revisar cruce","Guardado"].map((lbl,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:4}}>
              <div style={{width:22,height:22,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,
                background:paso>i+1?"var(--green)":paso===i+1?"var(--accent)":"rgba(255,255,255,.1)",
                color:paso>=i+1?"#000":"#64748b"}}>
                {paso>i+1?"✓":i+1}
              </div>
              <span style={{fontSize:11,color:paso===i+1?"#f59e0b":paso>i+1?"#10b981":"#64748b",fontWeight:paso===i+1?700:400}}>{lbl}</span>
              {i<2&&<span style={{color:"#374151",fontSize:10}}>→</span>}
            </div>
          ))}
        </div>
      </div>

      {/* PASO 1: Subir CSV + seleccionar máquina */}
      {paso===1&&(
        <div>
          {estadoMaquinas.length>0&&(
            <div className="section" style={{marginBottom:14}}>
              <div className="section-header"><h3>📋 Estado por máquina</h3><span style={{fontSize:11,color:"var(--muted)"}}>Toca una fila para elegir la máquina</span></div>
              <div style={{overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                  <thead><tr style={{background:"#fffbf0"}}>
                    <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Máquina</th>
                    <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Último abastecimiento (foto)</th>
                    <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Ventas importadas hasta</th>
                    <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Estado</th>
                  </tr></thead>
                  <tbody>
                    {estadoMaquinas.map(x=>(
                      <tr key={x.m.id} onClick={()=>setMaqId(x.m.id)} style={{cursor:"pointer",borderBottom:"1px solid rgba(245,158,11,.08)",background:maqId===x.m.id?"rgba(245,158,11,.08)":"transparent"}}>
                        <td style={{padding:"8px 12px",fontWeight:700}}>{x.m.nombre}</td>
                        <td style={{padding:"8px 12px"}}>{x.iniP?fmtTs(x.iniP):"—"}</td>
                        <td style={{padding:"8px 12px"}}>{x.ultImp?fmtTs(x.ultImp.hasta)+" (venta #"+x.ultImp.numHasta+")":"—"}</td>
                        <td style={{padding:"8px 12px",fontWeight:700,color:x.color}}>{x.estado}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <div className="section" style={{marginBottom:14}}>
            <div className="section-header"><h3>1. Selecciona la máquina</h3></div>
            <div style={{padding:"14px 16px"}}>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:10}}>
                {(data.maquinas||[]).filter(m=>m.activa).map(m=>(
                  <div key={m.id} onClick={()=>setMaqId(m.id)}
                    style={{padding:"12px",borderRadius:10,cursor:"pointer",
                      border:`2px solid ${maqId===m.id?"var(--accent)":"var(--border)"}`,
                      background:maqId===m.id?"rgba(245,158,11,.08)":"var(--surface2)",transition:"all .15s"}}>
                    <div style={{fontWeight:700,fontSize:13}}>{m.nombre}</div>
                    {m.ubicacion&&<div style={{fontSize:11,color:"var(--muted)"}}>📍 {m.ubicacion}</div>}
                    {m.comercioAtento&&<div style={{fontSize:10,color:"var(--accent)",marginTop:4}}>🔗 Atento: {m.comercioAtento}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="section">
            <div className="section-header"><h3>2. Sube el CSV de Atento</h3></div>
            <div style={{padding:"20px 16px"}}>
              <div style={{background:"#fffbf0",border:"2px dashed rgba(245,158,11,.4)",borderRadius:12,padding:"28px",textAlign:"center"}}>
                <div style={{fontSize:40,marginBottom:10}}>📄</div>
                <div style={{fontSize:14,fontWeight:700,marginBottom:6}}>Arrastra o selecciona el CSV de Atento</div>
                <div style={{fontSize:12,color:"var(--muted)",marginBottom:16}}>
                  Descárgalo desde Atento → Monitorización → Exportar CSV<br/>
                  El sistema lo procesará automáticamente
                </div>
                <label
                  onClick={e=>{if(!maqId){e.preventDefault();setAvisoMaq(true);alert("⚠️ No seleccionaste ninguna máquina.\n\nElige primero la máquina (paso 1) y luego sube el CSV.");}}}
                  style={{display:"inline-block",padding:"10px 24px",background:maqId?"var(--accent)":"#e5e7eb",borderRadius:10,cursor:maqId?"pointer":"not-allowed",fontWeight:700,fontSize:14,color:maqId?"#000":"#9ca3af"}}>
                  📂 Seleccionar CSV
                  <input type="file" accept=".csv,.txt" onChange={handleCSV} disabled={!maqId} style={{display:"none"}}/>
                </label>
              </div>
              {!maqId&&(avisoMaq
                ?<div style={{marginTop:10,padding:"10px 14px",background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.35)",borderRadius:8,fontSize:13,fontWeight:700,color:"var(--red)"}}>
                  ⛔ No seleccionaste ninguna máquina. Elige una en el paso 1 para poder subir el CSV.
                </div>
                :<div style={{marginTop:10,padding:"8px 12px",background:"rgba(245,158,11,.08)",borderRadius:8,fontSize:12,color:"var(--accent)"}}>
                  ⚠️ Selecciona la máquina primero para habilitar la subida del CSV.
                </div>)}
            </div>
          </div>
        </div>
      )}

      {/* PASO 2: Preview del cruce */}
      {paso===2&&csvData&&(
        <div>
          {errorCruce&&<div style={{background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.25)",borderRadius:10,padding:"10px 14px",marginBottom:12,fontSize:12,color:"var(--red)"}}>⚠️ {errorCruce}</div>}
          {!maqId&&(
            <div className="section" style={{marginBottom:14}}>
              <div className="section-header">
                <h3>¿De qué máquina es este CSV?</h3>
                <button className="btn btn-secondary btn-sm" onClick={()=>{setPaso(1);setCsvData(null);setCruce(null);}}>← Subir otro CSV</button>
              </div>
              <div style={{padding:"12px 16px"}}>
                <div style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>Leí {csvData.totalRows} registros{csvData.comercio?` del comercio ${csvData.comercio}`:""}. No pude identificar la máquina automáticamente, selecciónala:</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:8}}>
                  {(data.maquinas||[]).filter(m=>m.activa).map(m=>(
                    <div key={m.id} onClick={()=>setMaqId(m.id)} style={{padding:"10px 12px",borderRadius:9,cursor:"pointer",border:"2px solid var(--border)",background:"var(--surface2)"}}>
                      <div style={{fontWeight:700,fontSize:13}}>{m.nombre}</div>
                      {m.ubicacion&&<div style={{fontSize:11,color:"var(--muted)"}}>{m.ubicacion}</div>}
                    </div>
                  ))}
                </div>
                {csvData.comercio&&<div style={{fontSize:11,color:"var(--muted)",marginTop:10}}>💡 Edita la máquina en Máquinas y escribe el comercio {csvData.comercio} para que se detecte sola la próxima vez.</div>}
              </div>
            </div>
          )}
          {/* Botón re-cruzar si cambia máquina */}
          {!cruce&&maqId&&(
            <button className="btn btn-primary" style={{marginBottom:12,width:"100%"}} onClick={cruzarConPlanograma}>
              🔗 Cruzar CSV con planograma de {maq?.nombre}
            </button>
          )}

          {cruce&&(
            <div>
              {/* Control de duplicados, huecos y ciclos */}
              <div style={{background:"#fffbf0",border:"1px solid rgba(245,158,11,.3)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:12,display:"flex",gap:12,flexWrap:"wrap",alignItems:"center"}}>
                <span>📅 <strong>Período del CSV:</strong> {fmtTs(cruce.desde)} → {fmtTs(cruce.hasta)}</span>
                <span style={{color:"var(--muted)"}}>Formato de fecha:</span>
                <select value={csvData.formato||"dmy"} onChange={e=>cambiarFormatoFecha(e.target.value)} style={{padding:"4px 8px",border:"1px solid rgba(245,158,11,.3)",borderRadius:6,fontSize:12}}>
                  <option value="dmy">Día/Mes/Año (1/11/2026 = 1 de noviembre)</option>
                  <option value="mdy">Mes/Día/Año (1/11/2026 = 11 de enero)</option>
                </select>
                <span style={{color:"var(--muted)"}}>Si el período no coincide con lo que descargaste, cámbialo aquí.</span>
              </div>
              {((cruce.comercioErrado&&!posMovido)||cruce.variasMaquinas)&&(
                <div style={{background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.4)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,color:"var(--red)"}}>
                  ⛔ <strong>Este archivo no corresponde a {maq?.nombre}.</strong> {cruce.variasMaquinas?<>Trae ventas de {cruce.comerciosCsv.length} comercios ({cruce.comerciosCsv.join(", ")}): sube un archivo por máquina.</>:<>Es del comercio {cruce.comerciosCsv[0]}, que ya se importó como <strong>{cruce.otraMaquina?.nombre}</strong>. Elige la máquina correcta.</>} No se puede guardar así.
                  {cruce.comercioErrado&&!cruce.variasMaquinas&&(
                    <label style={{display:"flex",gap:8,alignItems:"flex-start",marginTop:8,color:"var(--text)",cursor:"pointer"}}>
                      <input type="checkbox" checked={posMovido} onChange={e=>{const on=e.target.checked;setPosMovido(on);if(on&&!corteMovido){const ult=(data.ventasAtento||[]).filter(v=>v.maquinaId===cruce.otraMaquina?.id&&String(v.comercio).trim()===cruce.comerciosCsv[0]).map(v=>String(v.hasta||v.fecha||"").slice(0,10)).sort().pop();setCorteMovido(ult?sumarDias(ult,1):"");}}} style={{marginTop:3}}/>
                      <span>Moví el POS (comercio {cruce.comerciosCsv[0]}) de {cruce.otraMaquina?.nombre} a <strong>{maq?.nombre}</strong>: este archivo sí es de {maq?.nombre}.</span>
                    </label>
                  )}
                </div>
              )}
              {cruce.comercioErrado&&posMovido&&!cruce.variasMaquinas&&(
                <div style={{background:"rgba(245,158,11,.1)",border:"1px solid rgba(245,158,11,.4)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,color:"var(--text)",display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
                  <span>🔀 POS {cruce.comerciosCsv[0]} movido de <strong>{cruce.otraMaquina?.nombre}</strong> a <strong>{maq?.nombre}</strong>. Se importan solo las ventas desde el</span>
                  <input type="date" value={corteMovido} onChange={e=>setCorteMovido(e.target.value)} style={{padding:"4px 8px",borderRadius:6,border:"1px solid var(--border)",background:"var(--card)",color:"var(--text)"}}/>
                  <label style={{cursor:"pointer",fontSize:12,color:"var(--muted)"}}><input type="checkbox" checked={posMovido} onChange={e=>setPosMovido(e.target.checked)}/> es de esta máquina</label>
                </div>
              )}
              {cruce.comercioNuevo&&(
                <div style={{background:"rgba(245,158,11,.1)",border:"1px solid rgba(245,158,11,.4)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:12,color:"var(--accent)"}}>
                  ⚠️ El comercio de este archivo ({cruce.comerciosCsv[0]}) es distinto al de las importaciones anteriores de {maq?.nombre}. Si es la misma máquina (por ejemplo cambió el POS) puedes continuar; si no, elige la máquina correcta.
                </div>
              )}
              {cruce.nuevasTotal===0&&(
                <div style={{background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.3)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,color:"var(--red)"}}>
                  ⛔ <strong>Todas las ventas de este CSV ya fueron importadas</strong> ({cruce.totalCsv} transacciones){cruce.previoHasta&&<> — ya tienes ventas de esta máquina hasta el <strong>{String(cruce.previoHasta).slice(0,16)}</strong></>}. No hay nada nuevo que guardar.
                </div>
              )}
              {cruce.omitidas>0&&cruce.nuevasTotal>0&&(
                <div style={{background:"rgba(245,158,11,.1)",border:"1px solid rgba(245,158,11,.4)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:12}}>
                  ⚠️ <strong>Este archivo repite ventas que ya registraste.</strong> {cruce.omitidas} de {cruce.totalCsv} transacciones ya estaban importadas{cruce.previoHasta&&<> (había ventas hasta el <strong>{String(cruce.previoHasta).slice(0,16)}</strong>)</>} y se omitieron. <strong>Solo se registrarán las {cruce.nuevasTotal} nuevas</strong>, desde el <strong>{String(cruce.desde).slice(0,16)}</strong> hasta el <strong>{String(cruce.hasta).slice(0,16)}</strong> (ventas #{cruce.numDesde} a #{cruce.numHasta}).
                  <div style={{marginTop:6,display:"flex",flexDirection:"column",gap:2}}>
                    {cruce.porFecha.map(f=><div key={f.fecha} style={{fontSize:11,color:"var(--muted)"}}>📅 {f.fecha}: {f.nuevas>0?<strong style={{color:"var(--green)"}}>{f.nuevas} nuevas</strong>:<span>ninguna nueva</span>}{f.enArchivo-f.nuevas>0&&<> · {f.enArchivo-f.nuevas} ya estaban</>}</div>)}
                  </div>
                </div>
              )}
              {cruce.sinNum>0&&(
                <div style={{background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.3)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:12,color:"var(--red)"}}>
                  ⚠️ {cruce.sinNum} transacciones no traen número de venta de Atento, por eso no se puede comprobar si ya estaban importadas. Revisa que no estés repitiendo un archivo.
                </div>
              )}
              {cruce.salto&&(
                <div style={{background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.3)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:12,color:"var(--red)"}}>
                  ⚠️ <strong>Faltan ventas.</strong> Lo último importado de esta máquina llega a la venta #{cruce.salto.desde-1} y este CSV empieza en la #{cruce.numDesde}. Faltan las ventas #{cruce.salto.desde} a #{cruce.salto.hasta}: sube primero el CSV que las incluya para no perder ventas.
                </div>
              )}
              {cruce.sinPlan&&(
                <div style={{background:"rgba(245,158,11,.1)",border:"1px solid rgba(245,158,11,.3)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:12,color:"var(--accent)"}}>
                  ⚠️ <strong>{maq?.nombre} no tiene ningún planograma.</strong> Pide al abastecedor que suba la foto del abastecimiento; mientras tanto las ventas quedan solo por Cod. Selección.
                </div>
              )}
              {cruce.ciclos.length>0&&(
                <div className="section" style={{marginBottom:14}}>
                  <div className="section-header"><h3>🔄 Ciclos de abastecimiento en este CSV</h3><span style={{fontSize:11,color:"var(--muted)"}}>Cada venta se asigna al producto que había en esa selección en ese momento</span></div>
                  <div style={{overflowX:"auto"}}>
                    <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                      <thead><tr style={{background:"#fffbf0"}}>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Abastecimiento (foto)</th>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Hasta</th>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Ventas</th>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Ingreso</th>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Sin identificar</th>
                      </tr></thead>
                      <tbody>
                        {cruce.ciclos.map((cy,k)=>(
                          <tr key={k} style={{borderBottom:"1px solid rgba(245,158,11,.08)"}}>
                            <td style={{padding:"8px 12px",fontWeight:600}}>{cy.plan?("📸 "+fmtTs(cy.inicio)+" · "+(cy.plan.usuarioNombre||"—")):"Sin planograma (ventas anteriores a la primera foto)"}</td>
                            <td style={{padding:"8px 12px"}}>{cy.plan?(cy.fin?fmtTs(cy.fin):"En curso"):"—"}</td>
                            <td style={{padding:"8px 12px",fontWeight:800,color:"var(--accent)"}}>{cy.ventas}</td>
                            <td style={{padding:"8px 12px"}}>{fmtS(cy.ingreso)}</td>
                            <td style={{padding:"8px 12px",color:cy.sinProducto?"var(--red)":"var(--muted)"}}>{cy.sinProducto||"-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Cards resumen */}
              <div className="cards" style={{marginBottom:14}}>
                <div className="card"><div className="card-label">💰 Ingreso total</div><div className="card-value">{fmtS(cruce.totalIng)}</div><div className="card-sub">{cruce.totalVentas} ventas</div></div>
                <div className="card"><div className="card-label">💵 Efectivo</div><div className="card-value" style={{color:"var(--green)",fontSize:18}}>{cruce.ef}</div><div className="card-sub">{fmtS(cruce.ingEf)} · {pct(cruce.ef,cruce.totalVentas)}</div></div>
                <div className="card"><div className="card-label">📱 Yape/QR</div><div className="card-value" style={{color:"#7c3aed",fontSize:18}}>{cruce.yape}</div><div className="card-sub">{fmtS(cruce.ingYape)} · {pct(cruce.yape,cruce.totalVentas)}</div></div>
                <div className="card"><div className="card-label">💳 Tarjeta</div><div className="card-value" style={{color:"var(--accent2)",fontSize:18}}>{cruce.tarj}</div><div className="card-sub">{fmtS(cruce.ingTarj)} · {pct(cruce.tarj,cruce.totalVentas)}</div></div>
                <div className="card"><div className="card-label">❌ Canceladas</div><div className="card-value" style={{color:"var(--muted)",fontSize:18}}>{cruce.totalCanceladas}</div></div>
                <div className="card"><div className="card-label">⚠️ Errores disp.</div><div className="card-value" style={{color:"var(--red)",fontSize:18}}>{cruce.totalErrores}</div></div>
              </div>

              {/* Tabla ventas por producto */}
              <div className="section" style={{marginBottom:14}}>
                <div className="section-header">
                  <h3>📦 Ventas por Cod. Selección (por abastecimiento)</h3>
                  <div style={{fontSize:11,color:"var(--muted)"}}>
                    {cruce.conProducto.length} con producto · {cruce.sinProducto.length} sin identificar
                  </div>
                </div>
                <div style={{overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                    <thead><tr style={{background:"#fffbf0"}}>
                      <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Cod. Selección</th>
                      <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Producto</th>
                      <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"right"}}>Ventas</th>
                      <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"right"}}>Ingreso</th>
                      <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"center"}}>💵</th>
                      <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"center"}}>📱</th>
                      <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"center"}}>💳</th>
                      <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Abastecimiento</th>
                    </tr></thead>
                    <tbody>
                      {cruce.ventasPorProducto.map((v,i)=>(
                        <tr key={i} style={{borderBottom:"1px solid rgba(245,158,11,.08)",background:!v.producto?"rgba(245,158,11,.03)":"transparent"}}>
                          <td style={{padding:"8px 12px",fontWeight:700}}>{v.espiral}</td>
                          <td style={{padding:"8px 12px"}}>
                            {v.producto
                              ?<span style={{fontWeight:600}}>{v.producto}</span>
                              :<span style={{color:"var(--muted)",fontStyle:"italic"}}>Sin identificar</span>
                            }
                          </td>
                          <td style={{padding:"8px 12px",textAlign:"right",fontWeight:800,color:"var(--accent)",fontSize:14}}>{v.qty}</td>
                          <td style={{padding:"8px 12px",textAlign:"right",fontWeight:700}}>{fmtS(v.ingreso)}</td>
                          <td style={{padding:"8px 12px",textAlign:"center",color:"var(--green)"}}>{v.ef||'-'}</td>
                          <td style={{padding:"8px 12px",textAlign:"center",color:"#7c3aed"}}>{v.yape||'-'}</td>
                          <td style={{padding:"8px 12px",textAlign:"center",color:"var(--accent2)"}}>{v.tarj||'-'}</td>
                          <td style={{padding:"8px 12px",fontSize:10,color:"var(--muted)"}}>
                            {v.planFecha?`📅 ${v.planFecha}`:"—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {cruce.ranking.length>0&&(
                <div className="section" style={{marginBottom:14}}>
                  <div className="section-header"><h3>🏆 Ranking de productos (más → menos vendidos)</h3></div>
                  <div style={{overflowX:"auto"}}>
                    <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                      <thead><tr style={{background:"#fffbf0"}}>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>#</th>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Producto</th>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Cod. Selección</th>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Ventas</th>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>Ingreso</th>
                        <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left"}}>% de ventas</th>
                      </tr></thead>
                      <tbody>
                        {cruce.ranking.map((r,k)=>(
                          <tr key={k} style={{borderBottom:"1px solid rgba(245,158,11,.08)"}}>
                            <td style={{padding:"8px 12px",color:"var(--muted)"}}>{k+1}</td>
                            <td style={{padding:"8px 12px",fontWeight:600}}>{r.producto}</td>
                            <td style={{padding:"8px 12px"}}>{r.espirales.join(", ")}</td>
                            <td style={{padding:"8px 12px",fontWeight:800,color:"var(--accent)"}}>{r.qty}</td>
                            <td style={{padding:"8px 12px"}}>{fmtS(r.ingreso)}</td>
                            <td style={{padding:"8px 12px",color:"var(--muted)"}}>{pct(r.qty,cruce.totalVentas)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {cruce.sinVentas.length>0&&(
                <div className="section" style={{marginBottom:14}}>
                  <div className="section-header"><h3>🐌 Sin ventas en lo importado ({cruce.sinVentas.length})</h3></div>
                  <div style={{padding:"10px 16px",display:"flex",flexWrap:"wrap",gap:6}}>
                    {cruce.sinVentas.map((x,k)=>(
                      <span key={k} style={{fontSize:11,padding:"3px 9px",borderRadius:20,background:"rgba(100,116,139,.12)",color:"var(--muted)",fontWeight:600}}>{x.espiral} · {x.producto}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Errores de dispensado */}
              {cruce.errores?.length>0&&(
                <div className="section" style={{marginBottom:14}}>
                  <div className="section-header"><h3>⚠️ Errores de dispensado ({cruce.errores.length})</h3></div>
                  <div style={{overflowX:"auto"}}>
                    <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                      <thead><tr style={{background:"#fffbf0"}}>
                        <th style={{padding:"8px 12px",color:"var(--red)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Fecha</th>
                        <th style={{padding:"8px 12px",color:"var(--red)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Espiral</th>
                        <th style={{padding:"8px 12px",color:"var(--red)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Producto</th>
                        <th style={{padding:"8px 12px",color:"var(--red)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Valor</th>
                        <th style={{padding:"8px 12px",color:"var(--red)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Pago</th>
                      </tr></thead>
                      <tbody>
                        {cruce.errores.map((e,i)=>{
                          const planItem=cruce.ventasPorProducto.find(v=>v.espiral===e.espiral);
                          return(
                            <tr key={i} style={{borderBottom:"1px solid rgba(245,158,11,.08)"}}>
                              <td style={{padding:"8px 12px"}}>{e.fecha}</td>
                              <td style={{padding:"8px 12px",fontWeight:700}}>{e.espiral}</td>
                              <td style={{padding:"8px 12px"}}>{planItem?.producto||<span style={{color:"var(--muted)",fontStyle:"italic"}}>Sin identificar</span>}</td>
                              <td style={{padding:"8px 12px"}}>{fmtS(e.valor)}</td>
                              <td style={{padding:"8px 12px"}}>{e.pago}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Botones acción */}
              <div style={{display:"flex",gap:10,justifyContent:"space-between",flexWrap:"wrap"}}>
                <button className="btn btn-secondary" onClick={()=>{setPaso(1);setCsvData(null);setCruce(null);}}>← Subir otro CSV</button>
                <button className="btn btn-primary" onClick={guardarVentas} disabled={guardando||cruce.nuevasTotal===0}
                  style={{padding:"12px 24px",fontSize:14}}>
                  {guardando?"⏳ Guardando...":"💾 Guardar ventas en GAMATIC"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PASO 3: Guardado exitoso */}
      {paso===3&&(
        <div className="section">
          <div style={{padding:40,textAlign:"center"}}>
            <div style={{fontSize:60,marginBottom:16}}>✅</div>
            <div style={{fontSize:18,fontWeight:800,color:"var(--green)",marginBottom:8}}>¡Ventas registradas!</div>
            <div style={{fontSize:13,color:"var(--muted)",marginBottom:8}}>
              {cruce?.totalVentas} ventas de {maq?.nombre} guardadas en GAMATIC
            </div>
            <div style={{fontSize:12,color:"var(--muted)",marginBottom:24}}>
              Las ventas ya aparecen en el módulo de Ventas del sistema.
            </div>
            <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap"}}>
              <button className="btn btn-primary" onClick={()=>{setPaso(1);setCsvData(null);setCruce(null);setMaqId("");}}>📄 Importar otro CSV</button>
              <button className="btn btn-secondary" onClick={()=>setPaso(1)}>Ver historial</button>
            </div>
          </div>
        </div>
      )}

      {/* HISTORIAL */}
      {paso===1&&(data.ventasAtento||[]).length>0&&(
        <div className="section" style={{marginTop:16}}>
          <div className="section-header">
            <h3>Historial de importaciones</h3>
            <MesNav mes={mes} setMes={setMes}/>
          </div>
          {historial.length>0?(
            <div style={{padding:"12px 16px",borderBottom:"1px solid rgba(245,158,11,.15)"}}>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(110px,1fr))",gap:8,marginBottom:12}}>
                {[["Ventas",resumenMes.ventas,"var(--accent)"],["Ingreso",fmtS(resumenMes.ingreso),"var(--green)"],["💵 Efectivo",resumenMes.ef,"var(--green)"],["📱 Yape/QR",resumenMes.yape,"#7c3aed"],["💳 Tarjeta",resumenMes.tarj,"var(--accent2)"]].map(([l,v,col])=>(
                  <div key={l} style={{background:"var(--surface2)",borderRadius:8,padding:"8px 10px",textAlign:"center"}}>
                    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase"}}>{l}</div>
                    <div style={{fontSize:16,fontWeight:800,color:col}}>{v}</div>
                  </div>
                ))}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:12}}>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",marginBottom:6}}>🏆 Más vendidos</div>
                  {resumenMes.ranking.slice(0,8).map((r,k)=>(
                    <div key={k} style={{display:"flex",justifyContent:"space-between",gap:8,fontSize:12,padding:"3px 0",borderBottom:"1px solid rgba(245,158,11,.08)"}}><span>{k+1}. {r.producto}</span><strong>{r.qty}</strong></div>
                  ))}
                </div>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",textTransform:"uppercase",marginBottom:6}}>🐌 Menos vendidos</div>
                  {[...resumenMes.ranking].reverse().slice(0,8).map((r,k)=>(
                    <div key={k} style={{display:"flex",justifyContent:"space-between",gap:8,fontSize:12,padding:"3px 0",borderBottom:"1px solid rgba(245,158,11,.08)"}}><span>{r.producto}</span><strong>{r.qty}</strong></div>
                  ))}
                </div>
              </div>
              <div style={{fontSize:10,color:"var(--muted)",marginTop:8}}>Si elegiste una máquina arriba, el resumen es solo de esa máquina. El nombre del producto aparece cuando el abastecedor subió el planograma; si no, se muestra la máquina y el Cod. Selección.</div>
            </div>
          ):(
            <div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Sin importaciones en {nombreMes(mes)}. Usa las flechas del mes para ver otros meses.</div>
          )}
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr style={{background:"#fffbf0"}}>
                <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Fecha</th>
                <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Máquina</th>
                <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Ventas</th>
                <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Ingreso</th>
                <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>💵/📱/💳</th>
                <th style={{padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Acciones</th>
              </tr></thead>
              <tbody>
                {historial.map(v=>(
                  <tr key={v.id} style={{borderBottom:"1px solid rgba(245,158,11,.08)"}}>
                    <td style={{padding:"8px 12px"}}>{v.fecha}</td>
                    <td style={{padding:"8px 12px",fontWeight:700}}>{v.maquinaNombre||"—"}</td>
                    <td style={{padding:"8px 12px",fontWeight:800,color:"var(--accent)"}}>{v.totalVentas}</td>
                    <td style={{padding:"8px 12px",fontWeight:700}}>{fmtS(v.totalIngreso)}</td>
                    <td style={{padding:"8px 12px",fontSize:11,color:"var(--muted)"}}>
                      💵{v.pagoEfectivo||0} 📱{v.pagoYape||0} 💳{v.pagoTarjeta||0}
                    </td>
                    <td style={{padding:"8px 12px"}}>
                      <div style={{display:"flex",gap:6}}>
                        <button className="btn btn-secondary btn-sm" onClick={()=>setDetalleMod(v)}>Ver</button>
                        <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(v)}><Icon name="trash" size={11}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal detalle */}
      {detalleMod&&(
        <div className="modal-overlay"><div className="modal" style={{maxWidth:560}}>
          <ModalHeader titulo={`Ventas Atento — ${detalleMod.maquinaNombre}`} subtitulo={`${detalleMod.desde?fmtTs(detalleMod.desde)+" → "+fmtTs(detalleMod.hasta):detalleMod.fecha} · ${detalleMod.totalVentas} ventas · ${fmtS(detalleMod.totalIngreso)} · 💵${detalleMod.pagoEfectivo||0} 📱${detalleMod.pagoYape||0} 💳${detalleMod.pagoTarjeta||0}`} onClose={()=>setDetalleMod(null)}/>
          <div style={{overflowX:"auto",maxHeight:400}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr style={{background:"#fffbf0"}}>
                <th style={{padding:"7px 10px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Esp.</th>
                <th style={{padding:"7px 10px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Producto</th>
                <th style={{padding:"7px 10px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Qty</th>
                <th style={{padding:"7px 10px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)"}}>Ingreso</th>
              </tr></thead>
              <tbody>
                {(detalleMod.ventasPorProducto||[]).map((v,i)=>(
                  <tr key={i} style={{borderBottom:"1px solid rgba(245,158,11,.08)"}}>
                    <td style={{padding:"7px 10px",fontWeight:700}}>{v.espiral}</td>
                    <td style={{padding:"7px 10px"}}>{v.producto||<span style={{color:"var(--muted)",fontStyle:"italic"}}>Sin identificar</span>}</td>
                    <td style={{padding:"7px 10px",fontWeight:800,color:"var(--accent)"}}>{v.qty}</td>
                    <td style={{padding:"7px 10px",fontWeight:700}}>{fmtS(v.ingreso)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="modal-actions"><button className="btn btn-primary" onClick={()=>setDetalleMod(null)}>Cerrar</button></div>
        </div></div>
      )}

      {confirmDel&&<ConfirmDelete texto={`¿Eliminar esta importación del ${confirmDel.fecha}? También se quitarán las ventas que generó en el módulo Ventas y podrás volver a importar ese CSV.`} onConfirm={async()=>{await supabase.from("ventas").delete().eq("ventas_atento_id",confirmDel.id);await del("ventasAtento",confirmDel.id);setConfirmDel(null);}} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// Módulos de cada rol base = su menú real (así la pantalla de Roles nunca se desajusta del menú)
function navDeBase(rb){return rb==="admin"?ADMIN_NAV:rb==="almacenero"?ALMACENERO_NAV:ABASTECEDOR_NAV;}


// ═══════════════════════════════════════════════════════════════════════════════
// MÓDULO: GESTIÓN DE ROLES Y PERMISOS (Admin)
// ═══════════════════════════════════════════════════════════════════════════════
function GestionRoles({data,save,del}){
  const [modal,setModal]=useState(false);
  const [editando,setEditando]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const [modalBase,setModalBase]=useState(null); // opciones de un rol base: {rb, sel:[ids activos]}
  const EF={nombre:"",descripcion:"",rolBase:"abastecedor",modulos:[]};
  const [form,setForm]=useState(EF);

  const roles=data.roles||[];
  const rolesBase=['admin','abastecedor','almacenero'];
  const ROL_LABEL={admin:"🔐 Administrador",abastecedor:"🔧 Abastecedor",almacenero:"🏭 Almacenero"};

  const todosIds=(rolBase)=>navDeBase(rolBase).filter(i=>i.id).map(i=>i.id);
  const filaBase=(rb)=>roles.find(r=>r.id==="rol_"+rb)||null;
  const ocultosBase=(rb)=>{const f=filaBase(rb);return Array.isArray(f&&f.ocultos)?f.ocultos:[];};
  // módulos que hoy ve un rol base = su menú menos lo que el administrador desactivó
  const getModulosBase=(rolBase)=>todosIds(rolBase).filter(id=>rolBase==="admin"||!ocultosBase(rolBase).includes(id));
  const getTodosModulos=(rolBase)=>navDeBase(rolBase).map(i=>i.section?{section:i.section}:{id:i.id,label:i.label});

  const abrirNuevo=()=>{
    setForm({...EF,modulos:getModulosBase('abastecedor')});
    setEditando(null);setModal(true);
  };
  const abrirEditar=(r)=>{
    setForm({nombre:r.nombre,descripcion:r.descripcion||"",rolBase:r.rolBase,modulos:r.modulos||getModulosBase(r.rolBase)});
    setEditando(r);setModal(true);
  };
  const cambiarBase=(rolBase)=>{
    setForm(f=>({...f,rolBase,modulos:getModulosBase(rolBase)}));
  };
  const toggleMod=(id)=>setForm(f=>({...f,modulos:f.modulos.includes(id)?f.modulos.filter(x=>x!==id):[...f.modulos,id]}));
  const selTodos=(rolBase)=>setForm(f=>({...f,modulos:todosIds(rolBase)}));
  const deselTodos=()=>setForm(f=>({...f,modulos:[]}));

  // ── Activar / desactivar opciones de un rol base (abastecedor, almacenero) ──
  const abrirBase=(rb)=>setModalBase({rb,sel:getModulosBase(rb)});
  const toggleBase=(id)=>setModalBase(m=>({...m,sel:m.sel.includes(id)?m.sel.filter(x=>x!==id):[...m.sel,id]}));
  const guardarBase=async(rb,sel)=>{
    if(!sel.length)return;
    const ocultos=todosIds(rb).filter(id=>!sel.includes(id));
    const NOMBRES={abastecedor:"Abastecedor",almacenero:"Almacenero"};
    const f=filaBase(rb)||{nombre:NOMBRES[rb]||rb,descripcion:"",creadoEn:today()};
    setModalBase(null);
    await save("roles","rol_"+rb,{...f,id:"rol_"+rb,rolBase:rb,modulos:[],ocultos,activo:true});
  };

  const doSave=async()=>{
    if(!form.nombre)return;
    setModal(false);
    const id=editando?.id||uid();
    await save("roles",id,{id,nombre:form.nombre,descripcion:form.descripcion,rolBase:form.rolBase,modulos:form.modulos,activo:true,creadoEn:today()});
    setForm(EF);setEditando(null);
  };

  // Cuántos usuarios tienen cada rol
  const usuariosPorRol=(rolId)=>(data.usuarios||[]).filter(u=>u.rolId===rolId).length;

  return(
    <div>
      <div style={{background:"#fffbf0",border:"1px solid rgba(245,158,11,.3)",borderRadius:10,padding:"11px 14px",fontSize:12,marginBottom:16,color:"var(--muted)"}}>
        <strong style={{color:"var(--accent)"}}>🔐 Roles y permisos</strong> — Crea roles personalizados basados en Admin, Abastecedor o Almacenero, y ajusta qué módulos puede ver cada uno. También puedes activar o desactivar las opciones de los roles Abastecedor y Almacenero con «⚙️ Configurar opciones». Luego asigna el rol a cada usuario en <strong>Gestión de usuarios</strong>.
      </div>

      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:14}}>
        <button className="btn btn-primary" onClick={abrirNuevo}><Icon name="plus" size={14}/> Nuevo rol</button>
      </div>

      {/* Roles del sistema (no editables) */}
      <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",textTransform:"uppercase",marginBottom:8}}>Roles base del sistema</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:10,marginBottom:20}}>
        {rolesBase.map(rb=>{
          const nOcultas=rb==="admin"?0:ocultosBase(rb).length;
          const nUsr=(data.usuarios||[]).filter(u=>u.rol===rb&&!u.rolId).length;
          return(
            <div key={rb} style={{background:"var(--surface2)",border:"1px solid "+(nOcultas?"var(--accent)":"var(--border)"),borderRadius:10,padding:"12px 14px"}}>
              <div style={{fontWeight:700,fontSize:13,marginBottom:3}}>{ROL_LABEL[rb]}</div>
              <div style={{fontSize:11,color:"var(--muted)",marginBottom:8}}>{getModulosBase(rb).length} de {todosIds(rb).length} opciones activas · {nUsr} usuario(s)</div>
              {rb==="admin"
                ?<span style={{fontSize:10,padding:"2px 8px",borderRadius:20,background:"rgba(100,116,139,.15)",color:"var(--muted)",fontWeight:600}}>🔒 Acceso completo (fijo)</span>
                :<div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                  <button className="btn btn-secondary btn-sm" onClick={()=>abrirBase(rb)}>⚙️ Configurar opciones</button>
                  {nOcultas>0&&<span style={{fontSize:10,padding:"2px 8px",borderRadius:20,background:"rgba(245,158,11,.15)",color:"var(--accent)",fontWeight:700}}>{nOcultas} desactivada{nOcultas!==1?"s":""}</span>}
                </div>}
            </div>
          );
        })}
      </div>

      {/* Roles personalizados */}
      {roles.filter(r=>!['rol_admin','rol_abastecedor','rol_almacenero'].includes(r.id)).length>0&&(
        <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",textTransform:"uppercase",marginBottom:8}}>Roles personalizados</div>
      )}
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {roles.filter(r=>!['rol_admin','rol_abastecedor','rol_almacenero'].includes(r.id)).map(r=>{
          const nUsuarios=usuariosPorRol(r.id);
          const modulos=r.modulos||[];
          return(
            <div key={r.id} className="section" style={{marginBottom:0}}>
              <div style={{padding:"14px 16px"}}>
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
                  <div>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:3}}>
                      <div style={{fontWeight:800,fontSize:15}}>{r.nombre}</div>
                      <span style={{fontSize:10,padding:"2px 8px",borderRadius:20,background:"rgba(245,158,11,.12)",color:"var(--accent)",fontWeight:600}}>
                        Basado en {ROL_LABEL[r.rolBase]||r.rolBase}
                      </span>
                    </div>
                    {r.descripcion&&<div style={{fontSize:12,color:"var(--muted)",marginBottom:6}}>{r.descripcion}</div>}
                    <div style={{fontSize:11,color:"var(--muted)"}}>
                      {modulos.length} módulos · {nUsuarios} usuario(s) asignado(s)
                      {nUsuarios>0&&<span style={{display:"block",color:"var(--accent2)",marginTop:3}}>👤 {(data.usuarios||[]).filter(u=>u.rolId===r.id).map(u=>String(u.nombre||"").trim()).join(", ")}</span>}
                    </div>
                  </div>
                  <div style={{display:"flex",gap:7}}>
                    <button className="btn btn-secondary btn-sm" onClick={()=>abrirEditar(r)}><Icon name="edit" size={12}/> Editar</button>
                    <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel(r)} disabled={nUsuarios>0}><Icon name="trash" size={12}/></button>
                  </div>
                </div>
                {/* Preview módulos */}
                <div style={{marginTop:10,display:"flex",flexWrap:"wrap",gap:5}}>
                  {modulos.slice(0,8).map(m=>{
                    const mod=[...ADMIN_NAV,...ABASTECEDOR_NAV,...ALMACENERO_NAV].find(x=>x.id===m);
                    return mod?<span key={m} style={{fontSize:10,padding:"2px 8px",borderRadius:20,background:"rgba(59,130,246,.1)",color:"var(--accent2)",fontWeight:600}}>{mod.label}</span>:null;
                  })}
                  {modulos.length>8&&<span style={{fontSize:10,color:"var(--muted)",padding:"2px 8px"}}>+{modulos.length-8} más</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal crear/editar rol */}
      {modal&&<div className="modal-overlay"><div style={{background:"#fff",border:"1px solid rgba(245,158,11,.3)",borderRadius:16,padding:"24px 22px",width:"92%",maxWidth:600,maxHeight:"94vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(245,158,11,.1)"}}>
        <ModalHeader titulo={editando?"Editar rol":"+  Nuevo rol"} subtitulo={editando?editando.nombre:null} onClose={()=>{setModal(false);setEditando(null);}}/>

        <div className="form-row">
          <div className="form-group"><label>Nombre del rol</label>
            <input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} placeholder="Ej: Supervisor, Técnico, Auditor..."/>
          </div>
          <div className="form-group"><label>Descripción (opcional)</label>
            <input value={form.descripcion} onChange={e=>setForm({...form,descripcion:e.target.value})} placeholder="Para qué sirve este rol"/>
          </div>
        </div>

        {/* Base del rol */}
        <div style={{marginBottom:16}}>
          <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",textTransform:"uppercase",marginBottom:8}}>Heredar permisos de</div>
          <div style={{display:"flex",gap:8}}>
            {rolesBase.map(rb=>(
              <button key={rb} onClick={()=>cambiarBase(rb)}
                style={{flex:1,padding:"9px",borderRadius:9,border:`2px solid ${form.rolBase===rb?"var(--accent)":"var(--border)"}`,
                  background:form.rolBase===rb?"rgba(245,158,11,.08)":"var(--surface2)",cursor:"pointer",
                  fontSize:12,fontWeight:700,color:form.rolBase===rb?"var(--accent)":"var(--muted)"}}>
                {ROL_LABEL[rb]}
              </button>
            ))}
          </div>
          <div style={{fontSize:11,color:"var(--muted)",marginTop:6}}>
            Se cargarán los módulos del rol base. Puedes activar/desactivar los que necesites.
          </div>
        </div>

        {/* Módulos */}
        <div style={{marginBottom:14}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
            <div style={{fontSize:11,fontWeight:700,color:"var(--muted)",textTransform:"uppercase"}}>
              Módulos disponibles — {form.modulos.length} seleccionados
            </div>
            <div style={{display:"flex",gap:6}}>
              <button onClick={()=>selTodos(form.rolBase)} style={{fontSize:11,color:"var(--accent)",background:"none",border:"none",cursor:"pointer",fontWeight:600}}>✅ Todos</button>
              <button onClick={deselTodos} style={{fontSize:11,color:"var(--red)",background:"none",border:"none",cursor:"pointer",fontWeight:600}}>✕ Ninguno</button>
            </div>
          </div>
          {getTodosModulos(form.rolBase).map((item,i)=>{
            if(item.section) return(
              <div key={i} style={{fontSize:10,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",marginTop:12,marginBottom:6,paddingBottom:4,borderBottom:"1px solid rgba(245,158,11,.15)"}}>
                {item.section}
              </div>
            );
            const activo=form.modulos.includes(item.id);
            return(
              <div key={item.id} onClick={()=>toggleMod(item.id)}
                style={{display:"flex",alignItems:"center",gap:10,padding:"8px 10px",borderRadius:8,cursor:"pointer",
                  background:activo?"rgba(245,158,11,.06)":"transparent",marginBottom:2,
                  border:`1px solid ${activo?"rgba(245,158,11,.2)":"transparent"}`,transition:"all .1s"}}>
                <div style={{width:18,height:18,borderRadius:5,border:`2px solid ${activo?"var(--accent)":"var(--border)"}`,
                  background:activo?"var(--accent)":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                  {activo&&<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>}
                </div>
                <span style={{fontSize:13,fontWeight:activo?600:400,color:activo?"var(--text)":"var(--muted)"}}>{item.label}</span>
              </div>
            );
          })}
        </div>

        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={()=>{setModal(false);setEditando(null);}}>Cancelar</button>
          <button className="btn btn-primary" onClick={doSave} disabled={!form.nombre||form.modulos.length===0}>
            {editando?"Guardar cambios":"Crear rol"}
          </button>
        </div>
      </div></div>}

      {modalBase&&(()=>{
        const rb=modalBase.rb;
        const total=todosIds(rb).length;
        const lk={fontSize:11,fontWeight:600,background:"none",border:"none",cursor:"pointer"};
        return(
          <div className="modal-overlay"><div style={{background:"#fff",border:"1px solid rgba(245,158,11,.3)",borderRadius:16,padding:"24px 22px",width:"92%",maxWidth:560,maxHeight:"94vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(245,158,11,.1)"}}>
            <ModalHeader titulo={"Opciones del rol "+(ROL_LABEL[rb]||rb)} subtitulo="Marca lo que verán los usuarios con este rol" onClose={()=>setModalBase(null)}/>
            <div style={{background:"#fffbf0",border:"1px solid rgba(245,158,11,.3)",borderRadius:9,padding:"9px 12px",fontSize:12,color:"var(--muted)",marginBottom:12}}>
              Lo que desmarques deja de verse en el menú de <strong>todos</strong> los usuarios con este rol. Quienes tengan un rol personalizado se rigen por ese rol. Los usuarios lo verán al actualizar la pantalla.
            </div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
              <span style={{fontSize:11,fontWeight:700,color:"var(--muted)",textTransform:"uppercase"}}>{modalBase.sel.length} de {total} activas</span>
              <div style={{display:"flex",gap:10}}>
                <button onClick={()=>setModalBase(m=>({...m,sel:todosIds(rb)}))} style={{...lk,color:"var(--accent)"}}>✅ Todas</button>
                <button onClick={()=>setModalBase(m=>({...m,sel:[]}))} style={{...lk,color:"var(--red)"}}>✕ Ninguna</button>
              </div>
            </div>
            {navDeBase(rb).map((item,k)=>{
              if(item.section)return(
                <div key={"s"+k} style={{fontSize:10,fontWeight:700,color:"var(--accent)",textTransform:"uppercase",marginTop:12,marginBottom:6,paddingBottom:4,borderBottom:"1px solid rgba(245,158,11,.15)"}}>{item.section}</div>
              );
              const activo=modalBase.sel.includes(item.id);
              return(
                <div key={item.id} onClick={()=>toggleBase(item.id)} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 10px",borderRadius:8,cursor:"pointer",background:activo?"rgba(245,158,11,.06)":"transparent",marginBottom:2,border:"1px solid "+(activo?"rgba(245,158,11,.2)":"transparent")}}>
                  <div style={{width:18,height:18,borderRadius:5,border:"2px solid "+(activo?"var(--accent)":"var(--border)"),background:activo?"var(--accent)":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    {activo&&<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>}
                  </div>
                  <span style={{fontSize:13,fontWeight:activo?600:400,color:activo?"var(--text)":"var(--muted)"}}>{item.label}</span>
                </div>
              );
            })}
            {modalBase.sel.length===0&&<div style={{color:"var(--red)",fontSize:12,marginTop:8}}>Deja al menos una opción activa.</div>}
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={()=>setModalBase(null)}>Cancelar</button>
              <button className="btn btn-secondary" onClick={()=>guardarBase(rb,todosIds(rb))}>Restaurar originales</button>
              <button className="btn btn-primary" onClick={()=>guardarBase(rb,modalBase.sel)} disabled={modalBase.sel.length===0}>Guardar</button>
            </div>
          </div></div>
        );
      })()}

      {confirmDel&&<ConfirmDelete
        texto={`¿Eliminar el rol "${confirmDel.nombre}"?`}
        onConfirm={async()=>{await del("roles",confirmDel.id);setConfirmDel(null);}}
        onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}


// ── Mensaje flotante al pasar el mouse (o tocar en el celular) sobre un nombre ──
function Tip({titulo,lineas,children}){
  const [pos,setPos]=useState(null);
  const mover=(e)=>setPos({x:e.clientX,y:e.clientY});
  const tocar=(e)=>{const t=e.touches&&e.touches[0];if(!t)return;setPos({x:t.clientX,y:t.clientY});setTimeout(()=>setPos(null),3500);};
  const todas=lineas||[];
  const lines=todas.slice(0,12);
  const extra=todas.length-lines.length;
  const W=300,H=40+lines.length*17;
  const vw=typeof window!=="undefined"?window.innerWidth:1200;
  const vh=typeof window!=="undefined"?window.innerHeight:800;
  return(
    <span onMouseEnter={mover} onMouseMove={mover} onMouseLeave={()=>setPos(null)} onTouchStart={tocar}
      style={{cursor:"help",textDecoration:"underline dotted",textDecorationColor:"#c9a24a",textUnderlineOffset:3}}>
      {children}
      {pos&&lines.length>0&&(
        <span style={{position:"fixed",zIndex:3000,pointerEvents:"none",display:"block",
          left:Math.max(8,Math.min(pos.x+14,vw-W-8)),
          top:(pos.y+20+H>vh)?Math.max(8,pos.y-H-12):pos.y+20,
          maxWidth:W,background:"#111827",color:"#f1f5f9",border:"1px solid #f59e0b",borderRadius:8,
          padding:"8px 12px",fontSize:12,fontWeight:500,lineHeight:1.45,textAlign:"left",whiteSpace:"normal",
          boxShadow:"0 6px 20px rgba(0,0,0,.35)"}}>
          {titulo&&<span style={{display:"block",fontWeight:800,color:"#f59e0b",marginBottom:3}}>{titulo}</span>}
          {lines.map((l,k)=><span key={k} style={{display:"block"}}>{l}</span>)}
          {extra>0&&<span style={{display:"block",color:"#94a3b8"}}>… y {extra} más</span>}
        </span>
      )}
    </span>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// REPORTES: pestañas (Atento detallado / Ranking general)
// ═══════════════════════════════════════════════════════════════════════════════
function Reportes({data}){
  const [tab,setTab]=useState("atento");
  return(
    <div>
      <div className="tabbar">
        {[["atento","📡 Atento detallado"],["ranking","📦 Ranking general"]].map(([id,lbl])=>(
          <button key={id} className={`tab-pill${tab===id?" active":""}`} onClick={()=>setTab(id)}>{lbl}</button>
        ))}
      </div>
      {tab==="atento"?<ReporteAtento data={data}/>:<ReportesRanking data={data}/>}
    </div>
  );
}

// ── REPORTE ATENTO: HELPERS ──────────────────────────────────────────────────
const DIAS_ES=["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
const normEspG=(x)=>{const s=String(x||"").trim();return /^[0-9]+$/.test(s)?String(parseInt(s,10)):s;};
const iniPlan=(p)=>(p.fecha||"")+" "+(p.hora||"00:00:00");
const esVacioTxt=(t)=>!t||/^(vac[ií]o|no visible)$/i.test(String(t).trim());
const sumarDias=(iso,n)=>{const d=new Date(iso+"T12:00:00");d.setDate(d.getDate()+n);const p=x=>String(x).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());};

// Cálculo puro del reporte: transacciones + planogramas + filtros => totales y rankings
function calcularReporteAtento(raw,planogramas,f){
  const planPorMaq={};
  (planogramas||[]).forEach(p=>{(planPorMaq[p.maquinaId]=planPorMaq[p.maquinaId]||[]).push(p);});
  Object.values(planPorMaq).forEach(arr=>arr.sort((a,b)=>iniPlan(a).localeCompare(iniPlan(b))));

  // Cada venta toma el producto que había en esa selección en ese momento (según la foto vigente)
  const conProd=raw.map(t=>{
    const arr=planPorMaq[t.maquinaId]||[];
    const ts=t.fecha+" "+(t.hora||"00:00:00");
    let plan=null;
    for(const p of arr){if(iniPlan(p)<=ts)plan=p;else break;}
    const it=plan?(plan.espirales||[]).find(e=>normEspG(e.espiral)===t.espiral):null;
    const producto=(it&&!esVacioTxt(it.producto))?String(it.producto).trim():null;
    return{...t,planId:plan?plan.id:null,producto,
      clave:producto?producto.toLowerCase():(t.maquinaId+"|"+t.espiral),
      etiqueta:producto||(t.maquinaNombre+" · Cod. "+t.espiral)};
  });

  const q=(f.busca||"").trim().toLowerCase();
  const filtradas=conProd.filter(t=>{
    if(f.desde&&t.fecha<f.desde)return false;
    if(f.hasta&&t.fecha>f.hasta)return false;
    if(f.maqF&&t.maquinaId!==f.maqF)return false;
    if(f.dowF!==""&&f.dowF!=null&&String(t.dow)!==String(f.dowF))return false;
    if(f.horaF){
      const h=t.hh;
      if(f.horaF==="man"&&!(h>=6&&h<12))return false;
      if(f.horaF==="tar"&&!(h>=12&&h<18))return false;
      if(f.horaF==="noch"&&!(h>=18&&h<24))return false;
      if(f.horaF==="mad"&&!(h>=0&&h<6))return false;
    }
    if(f.pagoF&&t.pago!==f.pagoF)return false;
    if(f.statusF&&t.statusG!==f.statusF)return false;
    if(q&&!t.etiqueta.toLowerCase().includes(q))return false;
    return true;
  });

  const ac=filtradas.filter(t=>t.statusG==="ACEPTADA");
  const errs=filtradas.filter(t=>t.statusG==="ERROR");
  const cans=filtradas.filter(t=>t.statusG==="CANCELADA");
  const suma=(arr)=>arr.reduce((s,t)=>s+t.valor,0);
  const ef=ac.filter(t=>t.pago==="Efectivo");
  const yape=ac.filter(t=>t.pago==="Yape/QR");
  const tarj=ac.filter(t=>t.pago==="Tarjeta");
  const dias=new Set(ac.map(t=>t.fecha));

  const pd={};
  ac.forEach(t=>{
    const d=pd[t.fecha]||(pd[t.fecha]={fecha:t.fecha,qty:0,ing:0,ef:0,yape:0,tarj:0});
    d.qty++;d.ing+=t.valor;
    if(t.pago==="Efectivo")d.ef++;else if(t.pago==="Yape/QR")d.yape++;else d.tarj++;
  });
  const porDia=Object.values(pd).sort((a,b)=>a.fecha.localeCompare(b.fecha));

  const horas=Array.from({length:24},()=>({ef:0,yape:0,tarj:0}));
  ac.forEach(t=>{
    const h=horas[t.hh];if(!h)return;
    if(t.pago==="Efectivo")h.ef++;else if(t.pago==="Yape/QR")h.yape++;else h.tarj++;
  });

  const pp={};
  ac.forEach(t=>{
    const r=pp[t.clave]||(pp[t.clave]={producto:t.etiqueta,identificado:!!t.producto,espirales:new Set(),maquinas:new Set(),porMaq:{},qty:0,ing:0,ef:0,yape:0,tarj:0});
    r.qty++;r.ing+=t.valor;r.espirales.add(t.espiral);r.maquinas.add(t.maquinaId);
    r.porMaq[t.maquinaId]=(r.porMaq[t.maquinaId]||0)+1;
    if(t.pago==="Efectivo")r.ef++;else if(t.pago==="Yape/QR")r.yape++;else r.tarj++;
  });
  const ranking=Object.values(pp)
    .map(r=>({...r,espirales:[...r.espirales].sort((a,b)=>(+a||0)-(+b||0)),maquinas:r.maquinas.size}))
    .sort((a,b)=>b.qty-a.qty);

  const pm={};
  filtradas.forEach(t=>{
    const r=pm[t.maquinaId]||(pm[t.maquinaId]={maquinaId:t.maquinaId,nombre:t.maquinaNombre,qty:0,ing:0,ef:0,yape:0,tarj:0,err:0});
    if(t.statusG==="ERROR")r.err++;
    if(t.statusG==="ACEPTADA"){
      r.qty++;r.ing+=t.valor;
      if(t.pago==="Efectivo")r.ef++;else if(t.pago==="Yape/QR")r.yape++;else r.tarj++;
    }
  });
  const porMaq=Object.values(pm).sort((a,b)=>b.ing-a.ing);

  // Selecciones del planograma que no vendieron (solo con una máquina elegida)
  const sinVentas=[];
  if(f.maqF){
    const plans=planPorMaq[f.maqF]||[];
    const d1=(f.desde||"0000-00-00")+" 00:00:00",d2=(f.hasta||"9999-12-31")+" 23:59:59";
    const vendidas=new Set(ac.map(t=>t.planId+"|"+t.espiral));
    plans.forEach((p,k)=>{
      const ini=iniPlan(p),fin=k<plans.length-1?iniPlan(plans[k+1]):null;
      if(ini<=d2&&(!fin||fin>d1)){
        (p.espirales||[]).forEach(e=>{
          if(esVacioTxt(e.producto))return;
          const sp=normEspG(e.espiral);
          if(!vendidas.has(p.id+"|"+sp))sinVentas.push({espiral:sp,producto:e.producto,planIni:ini});
        });
      }
    });
  }

  return{filtradas,ac,errs,cans,totalIng:suma(ac),nDias:dias.size,ef,yape,tarj,
    ingEf:suma(ef),ingYape:suma(yape),ingTarj:suma(tarj),porDia,horas,ranking,porMaq,sinVentas};
}
// ── FIN HELPERS REPORTE ATENTO ───────────────────────────────────────────────

function ReporteAtento({data}){
  const hoyL=ahoraLocal().fecha;
  const [desde,setDesde]=useState(hoyL.slice(0,8)+"01");
  const [hasta,setHasta]=useState(hoyL);
  const [maqF,setMaqF]=useState("");
  const [dowF,setDowF]=useState("");
  const [horaF,setHoraF]=useState("");
  const [pagoF,setPagoF]=useState("");
  const [statusF,setStatusF]=useState("");
  const [busca,setBusca]=useState("");
  const [raw,setRaw]=useState([]);
  const [cargando,setCargando]=useState(false);
  const [errorCarga,setErrorCarga]=useState("");
  const [detPage,setDetPage]=useState(50);
  const [tab,setTab]=useState("prod");

  // Carga las transacciones guardadas que tocan el rango de fechas elegido
  useEffect(()=>{
    let vivo=true;
    (async()=>{
      setCargando(true);setErrorCarga("");
      const {data:rows,error}=await supabase.from("ventas_atento")
        .select("id,maquina_id,maquina_nombre,desde,hasta,transacciones")
        .lte("desde",hasta+" 23:59:59").gte("hasta",desde+" 00:00:00");
      if(!vivo)return;
      if(error){setErrorCarga(error.message||"No se pudieron cargar las ventas");setRaw([]);setCargando(false);return;}
      const out=[];const visto=new Set();
      (rows||[]).forEach(r=>{
        (Array.isArray(r.transacciones)?r.transacciones:[]).forEach(t=>{
          let fecha=String(t.fecha||"");
          if(!/^[0-9]{4}-/.test(fecha)){const p=fecha.split(/[-/]/);if(p.length===3)fecha=p[2]+"-"+p[1].padStart(2,"0")+"-"+p[0].padStart(2,"0");}
          const hora=String(t.hora||"00:00:00");
          const st=String(t.status||"").toUpperCase();
          const num=t.num!=null?t.num:parseInt(t.numAtento,10);
          if(!isNaN(num)){const k=r.maquina_id+"|"+num;if(visto.has(k))return;visto.add(k);}
          out.push({
            maquinaId:r.maquina_id,maquinaNombre:String(r.maquina_nombre||"").trim(),
            fecha,hora,hh:parseInt(hora.split(":")[0],10)||0,dow:new Date(fecha+"T12:00:00").getDay(),
            statusG:st==="ACEPTADA"?"ACEPTADA":st.includes("ERROR")?"ERROR":st.includes("CANCEL")?"CANCELADA":"OTRO",
            valor:+t.valor||0,espiral:normEspG(t.espiral),pago:t.pago||"",num:isNaN(num)?null:num,
          });
        });
      });
      setRaw(out);setCargando(false);
    })();
    return()=>{vivo=false;};
  },[desde,hasta]);

  const R=useMemo(()=>calcularReporteAtento(raw,data.planogramas,{desde,hasta,maqF,dowF,horaF,pagoF,statusF,busca}),
    [raw,data.planogramas,desde,hasta,maqF,dowF,horaF,pagoF,statusF,busca]);

  const fmtM=(n)=>"S/ "+(+n||0).toFixed(2);
  const pct=(a,b)=>b?Math.round(a/b*100)+"%":"0%";
  const MS=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
  const fd=(iso)=>{if(!iso)return "";const [y,m,d]=iso.split("-");return (+d)+" "+MS[(+m)-1]+" "+y;};
  const thS={padding:"8px 12px",color:"var(--accent)",fontSize:10,textTransform:"uppercase",borderBottom:"1px solid rgba(245,158,11,.2)",textAlign:"left",whiteSpace:"nowrap",background:"#fffbf0"};
  const tdS={padding:"8px 12px",borderBottom:"1px solid rgba(245,158,11,.08)",fontSize:12};
  const inputS={padding:"7px 10px",border:"1px solid rgba(245,158,11,.3)",borderRadius:8,fontSize:12,background:"#fff",color:"var(--text)",outline:"none"};
  const lblS={fontSize:10,fontWeight:600,color:"#888",textTransform:"uppercase"};
  // Mensajes flotantes: ubicación de la máquina
  const maqPorId={};(data.maquinas||[]).forEach(m=>{maqPorId[m.id]=m;});
  const nombreMaq=(id,fb)=>String((maqPorId[id]&&maqPorId[id].nombre)||fb||"Máquina").trim();
  const ubicMaq=(id)=>{const m=maqPorId[id];return m?(String(m.ubicacion||"").trim()||"Sin ubicación registrada"):"Ubicación no disponible";};
  const tipMaq=(id,fb)=>({titulo:nombreMaq(id,fb),lineas:["📍 "+ubicMaq(id)]});
  const tipProdTx=(t)=>({titulo:t.producto,lineas:["📍 "+nombreMaq(t.maquinaId,t.maquinaNombre)+" — "+ubicMaq(t.maquinaId)]});
  const tipProd=(r)=>({titulo:r.producto,lineas:Object.entries(r.porMaq||{}).sort((a,b)=>b[1]-a[1]).map(([id,q])=>"📍 "+nombreMaq(id)+" — "+ubicMaq(id)+" · "+q+(q===1?" venta":" ventas"))});

  const mesAnt=(()=>{const [y,m]=hoyL.split("-").map(Number);const p=x=>String(x).padStart(2,"0");const f=d=>d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());return [f(new Date(y,m-2,1)),f(new Date(y,m-1,0))];})();
  const rapidos=[["Hoy",hoyL,hoyL],["Ayer",sumarDias(hoyL,-1),sumarDias(hoyL,-1)],["Últimos 7 días",sumarDias(hoyL,-6),hoyL],["Este mes",hoyL.slice(0,8)+"01",hoyL],["Mes anterior",mesAnt[0],mesAnt[1]],["Todo","2020-01-01",hoyL]];
  const maquinasLista=[...(data.maquinas||[])].sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||""));
  const maxDia=Math.max(...R.porDia.map(d=>d.qty),1);
  const maxHora=Math.max(...R.horas.map(h=>h.ef+h.yape+h.tarj),1);
  const detalle=[...R.filtradas].sort((a,b)=>(b.fecha+" "+b.hora).localeCompare(a.fecha+" "+a.hora));
  const nAc=R.ac.length;

  const exportarCSV=()=>{
    const cab=["Fecha","Hora","Dia","Maquina","Cod Seleccion","Producto","Valor","Pago","Estado","Num Venta"];
    const filas=detalle.map(t=>[t.fecha,t.hora,DIAS_ES[t.dow],t.maquinaNombre,t.espiral,t.producto||"",t.valor.toFixed(2),t.pago,t.statusG,t.num==null?"":t.num]);
    const csv="\uFEFF"+[cab,...filas].map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(";")).join("\r\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=url;a.download="reporte_atento_"+desde+"_a_"+hasta+".csv";a.click();URL.revokeObjectURL(url);
  };

  const cards=[
    ["💰 Ingresos",fmtM(R.totalIng),nAc+" ventas aceptadas","var(--accent)"],
    ["📦 Ventas por día",(nAc/(R.nDias||1)).toFixed(1),"en "+R.nDias+" día"+(R.nDias!==1?"s":""),"var(--green)"],
    ["🧾 Ticket promedio",fmtM(nAc?R.totalIng/nAc:0),"por venta","var(--accent)"],
    ["💵 Efectivo",R.ef.length,fmtM(R.ingEf)+" · "+pct(R.ef.length,nAc),"var(--green)"],
    ["📱 Yape / QR",R.yape.length,fmtM(R.ingYape)+" · "+pct(R.yape.length,nAc),"#7c3aed"],
    ["💳 Tarjeta",R.tarj.length,fmtM(R.ingTarj)+" · "+pct(R.tarj.length,nAc),"var(--accent2)"],
    ["⚠️ Errores",R.errs.length,"de dispensado","var(--red)"],
    ["❌ Canceladas",R.cans.length,"sin cobro","var(--muted)"],
  ];

  return(
    <div>
      {/* FILTROS */}
      <div className="section" style={{marginBottom:14}}>
        <div className="section-header">
          <h3>🔍 Filtros</h3>
          <span style={{fontSize:11,color:"var(--muted)"}}>{cargando?"⏳ Cargando...":(fd(desde)+" → "+fd(hasta)+" · "+nAc+" ventas")}</span>
        </div>
        <div style={{padding:"12px 16px"}}>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:12}}>
            {rapidos.map(([l,d1,d2])=>(
              <button key={l} className="btn btn-secondary btn-sm" onClick={()=>{setDesde(d1);setHasta(d2);setDetPage(50);}}>{l}</button>
            ))}
          </div>
          <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"flex-end"}}>
            <div style={{display:"flex",flexDirection:"column",gap:4}}><label style={lblS}>Desde</label><input type="date" value={desde} onChange={e=>e.target.value&&setDesde(e.target.value)} style={inputS}/></div>
            <div style={{display:"flex",flexDirection:"column",gap:4}}><label style={lblS}>Hasta</label><input type="date" value={hasta} onChange={e=>e.target.value&&setHasta(e.target.value)} style={inputS}/></div>
            <div style={{display:"flex",flexDirection:"column",gap:4}}><label style={lblS}>Máquina</label>
              <select value={maqF} onChange={e=>setMaqF(e.target.value)} style={inputS}>
                <option value="">Todas</option>
                {maquinasLista.map(m=><option key={m.id} value={m.id}>{(m.nombre||"").trim()}</option>)}
              </select>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:4}}><label style={lblS}>Día de la semana</label>
              <select value={dowF} onChange={e=>setDowF(e.target.value)} style={inputS}>
                <option value="">Todos</option>
                {[1,2,3,4,5,6,0].map(d=><option key={d} value={String(d)}>{DIAS_ES[d]}</option>)}
              </select>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:4}}><label style={lblS}>Hora</label>
              <select value={horaF} onChange={e=>setHoraF(e.target.value)} style={inputS}>
                <option value="">Todas</option>
                <option value="man">☀️ Mañana (6-12)</option>
                <option value="tar">🌤️ Tarde (12-18)</option>
                <option value="noch">🌙 Noche (18-24)</option>
                <option value="mad">🌌 Madrugada (0-6)</option>
              </select>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:4}}><label style={lblS}>Estado</label>
              <select value={statusF} onChange={e=>setStatusF(e.target.value)} style={inputS}>
                <option value="">Todos</option>
                <option value="ACEPTADA">✅ Aceptadas</option>
                <option value="ERROR">⚠️ Errores</option>
                <option value="CANCELADA">❌ Canceladas</option>
              </select>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:4}}><label style={lblS}>Producto / máquina</label>
              <input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar..." style={{...inputS,width:150}}/>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={()=>{setMaqF("");setDowF("");setHoraF("");setPagoF("");setStatusF("");setBusca("");setDetPage(50);}}>↺ Limpiar filtros</button>
          </div>
          <div style={{marginTop:12}}>
            <div style={{...lblS,marginBottom:6}}>Método de pago</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {[["","💳 Todos"],["Efectivo","💵 Efectivo"],["Yape/QR","📱 Yape / QR"],["Tarjeta","💳 Tarjeta"]].map(([v,l])=>(
                <div key={v||"todos"} onClick={()=>setPagoF(v)} style={{padding:"6px 14px",borderRadius:20,fontSize:12,fontWeight:700,cursor:"pointer",border:"2px solid "+(pagoF===v?"var(--accent)":"var(--border)"),background:pagoF===v?"var(--accent)":"#fff",color:pagoF===v?"#000":"var(--muted)"}}>{l}</div>
              ))}
            </div>
          </div>
          {desde>hasta&&<div style={{marginTop:10,fontSize:12,color:"var(--red)"}}>⚠️ La fecha "Desde" es posterior a "Hasta".</div>}
          {errorCarga&&<div style={{marginTop:10,fontSize:12,color:"var(--red)"}}>⚠️ {errorCarga}</div>}
        </div>
      </div>

      {!cargando&&raw.length===0&&!errorCarga&&(
        <div className="section" style={{marginBottom:14}}><div style={{padding:28,textAlign:"center",color:"var(--muted)",fontSize:13}}>
          No hay ventas de Atento importadas entre {fd(desde)} y {fd(hasta)}. Importa los CSV en <strong>Análisis → Ventas Atento</strong> o cambia el rango de fechas.
        </div></div>
      )}

      {/* TARJETAS */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10,marginBottom:14}}>
        {cards.map(([l,v,s,col])=>(
          <div key={l} className="card"><div className="card-label">{l}</div><div style={{fontSize:22,fontWeight:800,color:col}}>{v}</div><div className="card-sub">{s}</div></div>
        ))}
      </div>

      {/* VENTAS POR DÍA */}
      <div className="section" style={{marginBottom:14}}>
        <div className="section-header"><h3>📅 Ventas por día</h3><span style={{fontSize:10,color:"var(--muted)"}}>💵 efectivo · 📱 Yape/QR · 💳 tarjeta</span></div>
        <div style={{padding:"12px 14px",display:"flex",flexDirection:"column",gap:7}}>
          {R.porDia.length===0?<div style={{padding:16,textAlign:"center",color:"var(--muted)",fontSize:12}}>Sin ventas con estos filtros</div>:R.porDia.map(d=>(
            <div key={d.fecha} style={{display:"flex",alignItems:"center",gap:8,fontSize:12}}>
              <div style={{width:92,textAlign:"right",color:"#888",flexShrink:0,fontSize:11}}>{DIAS_ES[new Date(d.fecha+"T12:00:00").getDay()].slice(0,3)} {fd(d.fecha).slice(0,-5)}</div>
              <div style={{background:"var(--accent)",borderRadius:4,height:20,display:"flex",alignItems:"center",padding:"0 7px",fontSize:11,fontWeight:700,color:"#000",minWidth:24,width:Math.max(d.qty/maxDia*60,4)+"%"}}>{d.qty}</div>
              <div style={{color:"#888",fontSize:11}}>{fmtM(d.ing)} · 💵{d.ef} 📱{d.yape} 💳{d.tarj}</div>
            </div>
          ))}
        </div>
      </div>

      {/* DISTRIBUCIÓN POR HORA */}
      <div className="section" style={{marginBottom:14}}>
        <div className="section-header"><h3>🕐 Distribución por hora</h3></div>
        <div style={{display:"flex",alignItems:"flex-end",gap:3,height:90,padding:"8px 14px 0"}}>
          {R.horas.map((h,k)=>{
            const t=h.ef+h.yape+h.tarj;const pe=t?h.ef/t*100:0;const py=t?h.yape/t*100:0;
            return <div key={k} title={k+"h: "+t+" ventas (💵"+h.ef+" 📱"+h.yape+" 💳"+h.tarj+")"} style={{flex:1,minWidth:6,height:Math.max(t/maxHora*100,2)+"%",borderRadius:"3px 3px 0 0",background:"linear-gradient(to top,#10b981 "+pe+"%,#7c3aed "+pe+"% "+(pe+py)+"%,#3b82f6 "+(pe+py)+"% 100%)"}}/>;
          })}
        </div>
        <div style={{display:"flex",gap:3,padding:"4px 14px 10px",fontSize:9,color:"#aaa"}}>
          {R.horas.map((h,k)=><div key={k} style={{flex:1,textAlign:"center"}}>{k%3===0?k+"h":""}</div>)}
        </div>
      </div>

      {/* DETALLE EN PESTAÑAS */}
      <div className="section">
        <div style={{display:"flex",gap:6,padding:"10px 14px 0",borderBottom:"1px solid rgba(245,158,11,.15)",overflowX:"auto"}}>
          {[["prod","🏆 Productos"],["maq","🎰 Por máquina"],["sin","🐌 Sin ventas"],["err","⚠️ Errores"],["det","📋 Detalle"]].map(([id,l])=>(
            <button key={id} onClick={()=>setTab(id)} style={{padding:"7px 14px",borderRadius:"8px 8px 0 0",fontSize:12,fontWeight:600,cursor:"pointer",border:"none",background:tab===id?"var(--accent)":"transparent",color:tab===id?"#000":"#888",whiteSpace:"nowrap"}}>{l}</button>
          ))}
        </div>

        {tab==="prod"&&(
          <div style={{overflowX:"auto"}}>
            {R.ranking.length===0?<div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Sin ventas con estos filtros</div>:(
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead><tr><th style={thS}>#</th><th style={thS}>Producto</th><th style={thS}>Cod. Selección</th><th style={thS}>Máq.</th><th style={thS}>Ventas</th><th style={thS}>Ingreso</th><th style={thS}>% ventas</th><th style={thS}>💵</th><th style={thS}>📱</th><th style={thS}>💳</th></tr></thead>
                <tbody>
                  {R.ranking.map((r,k)=>(
                    <tr key={r.producto+"-"+k}>
                      <td style={{...tdS,color:"var(--muted)"}}>{k+1}</td>
                      <td style={{...tdS,fontWeight:600}}><Tip {...tipProd(r)}>{r.producto}</Tip>{!r.identificado&&<span style={{marginLeft:6,fontSize:9,color:"var(--muted)"}}>(sin foto)</span>}</td>
                      <td style={tdS}>{r.espirales.join(", ")}</td>
                      <td style={tdS}>{r.maquinas}</td>
                      <td style={{...tdS,fontWeight:800,color:"var(--accent)"}}>{r.qty}</td>
                      <td style={tdS}>{fmtM(r.ing)}</td>
                      <td style={{...tdS,color:"var(--muted)"}}>{pct(r.qty,nAc)}</td>
                      <td style={tdS}>{r.ef||"-"}</td><td style={tdS}>{r.yape||"-"}</td><td style={tdS}>{r.tarj||"-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab==="maq"&&(
          <div style={{overflowX:"auto"}}>
            {R.porMaq.length===0?<div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Sin datos con estos filtros</div>:(
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead><tr><th style={thS}>Máquina</th><th style={thS}>Ventas</th><th style={thS}>Ingreso</th><th style={thS}>% ingreso</th><th style={thS}>💵</th><th style={thS}>📱</th><th style={thS}>💳</th><th style={thS}>Errores</th></tr></thead>
                <tbody>
                  {R.porMaq.map(r=>(
                    <tr key={r.maquinaId}>
                      <td style={{...tdS,fontWeight:700}}><Tip {...tipMaq(r.maquinaId,r.nombre)}>{r.nombre}</Tip></td>
                      <td style={{...tdS,fontWeight:800,color:"var(--accent)"}}>{r.qty}</td>
                      <td style={tdS}>{fmtM(r.ing)}</td>
                      <td style={{...tdS,color:"var(--muted)"}}>{pct(r.ing,R.totalIng)}</td>
                      <td style={tdS}>{r.ef||"-"}</td><td style={tdS}>{r.yape||"-"}</td><td style={tdS}>{r.tarj||"-"}</td>
                      <td style={{...tdS,color:r.err?"var(--red)":"var(--muted)"}}>{r.err||"-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab==="sin"&&(
          <div style={{padding:"14px 16px"}}>
            {!maqF?<div style={{color:"var(--muted)",fontSize:13}}>Elige una <strong>máquina</strong> en los filtros para ver qué selecciones de su planograma no vendieron nada en el período.</div>
              :R.sinVentas.length===0?<div style={{color:"var(--muted)",fontSize:13}}>Todas las selecciones con producto vendieron algo (o la máquina no tiene planograma en este período).</div>
              :<div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                {R.sinVentas.map((x,k)=>(<span key={k} style={{fontSize:11,padding:"3px 9px",borderRadius:20,background:"rgba(100,116,139,.12)",color:"var(--muted)",fontWeight:600}}>{x.espiral} · {x.producto}</span>))}
              </div>}
          </div>
        )}

        {tab==="err"&&(
          <div style={{overflowX:"auto"}}>
            {R.errs.length===0?<div style={{padding:24,textAlign:"center",color:"var(--muted)",fontSize:13}}>Sin errores de dispensado con estos filtros</div>:(
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead><tr><th style={thS}>Fecha</th><th style={thS}>Hora</th><th style={thS}>Máquina</th><th style={thS}>Cod.</th><th style={thS}>Producto</th><th style={thS}>Valor</th><th style={thS}>Pago</th></tr></thead>
                <tbody>
                  {R.errs.map((t,k)=>(
                    <tr key={k}><td style={tdS}>{fd(t.fecha)}</td><td style={tdS}>{t.hora}</td><td style={tdS}><Tip {...tipMaq(t.maquinaId,t.maquinaNombre)}>{t.maquinaNombre}</Tip></td><td style={{...tdS,fontWeight:700}}>{t.espiral}</td><td style={tdS}>{t.producto?<Tip {...tipProdTx(t)}>{t.producto}</Tip>:"—"}</td><td style={tdS}>{fmtM(t.valor)}</td><td style={tdS}>{t.pago}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab==="det"&&(
          <div>
            <div style={{padding:"10px 14px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap"}}>
              <span style={{fontSize:12,color:"var(--muted)"}}>{detalle.length} transacciones</span>
              <button className="btn btn-secondary btn-sm" onClick={exportarCSV} disabled={detalle.length===0}>⬇️ Exportar CSV</button>
            </div>
            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead><tr><th style={thS}>Fecha</th><th style={thS}>Hora</th><th style={thS}>Día</th><th style={thS}>Máquina</th><th style={thS}>Cod.</th><th style={thS}>Producto</th><th style={thS}>Valor</th><th style={thS}>Pago</th><th style={thS}>Estado</th><th style={thS}>N° venta</th></tr></thead>
                <tbody>
                  {detalle.slice(0,detPage).map((t,k)=>(
                    <tr key={k}>
                      <td style={tdS}>{fd(t.fecha)}</td><td style={tdS}>{t.hora}</td><td style={tdS}>{DIAS_ES[t.dow]}</td>
                      <td style={tdS}><Tip {...tipMaq(t.maquinaId,t.maquinaNombre)}>{t.maquinaNombre}</Tip></td><td style={{...tdS,fontWeight:700}}>{t.espiral}</td>
                      <td style={tdS}>{t.producto?<Tip {...tipProdTx(t)}>{t.producto}</Tip>:"—"}</td><td style={tdS}>{fmtM(t.valor)}</td><td style={tdS}>{t.pago}</td>
                      <td style={{...tdS,color:t.statusG==="ACEPTADA"?"var(--green)":t.statusG==="ERROR"?"var(--red)":"var(--muted)",fontWeight:600}}>{t.statusG}</td>
                      <td style={{...tdS,color:"var(--muted)"}}>{t.num==null?"":"#"+t.num}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {detalle.length>detPage&&<div onClick={()=>setDetPage(p=>p+50)} style={{padding:12,textAlign:"center",fontSize:12,color:"var(--accent)",cursor:"pointer",fontWeight:600,borderTop:"1px solid rgba(245,158,11,.1)"}}>Ver 50 más…</div>}
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MÓDULO: FOTOS POR LEER
// El abastecedor sube la foto de la máquina recargada y queda guardada; aquí otro usuario la lee.
// ═══════════════════════════════════════════════════════════════════════════════
function FotosPorLeer({data,save,del,sesionUsuario=null,recargar=null}){
  const [vista,setVista]=useState("pendientes"); // pendientes | leidas
  const [leyendo,setLeyendo]=useState(null);     // foto que se está leyendo
  const [confirmDel,setConfirmDel]=useState(null);
  const [zoomUrl,setZoomUrl]=useState(null);
  const [errorDel,setErrorDel]=useState("");
  const [actualizando,setActualizando]=useState(false);
  const [,setTick]=useState(0);
  const vivo=useRef(true);
  useEffect(()=>()=>{vivo.current=false;},[]);
  const avisar=()=>{if(vivo.current)setTick(t=>t+1);}; // vuelve a dibujar cuando cambia el estado de una lectura

  // al abrir la pantalla se traen las fotos más recientes
  useEffect(()=>{if(recargar)recargar();},[]);

  const orden=(a,b)=>((b.fecha||"")+" "+(b.hora||"")).localeCompare((a.fecha||"")+" "+(a.hora||""));
  const fotos=[...(data.fotosMaquina||[])].sort(orden);
  const pend=fotos.filter(f=>f.estado==="pendiente");
  const leidas=fotos.filter(f=>f.estado==="leida").slice(0,40);

  // La IA lee en segundo plano las fotos pendientes (de una en una) para que al abrirlas el resultado ya esté listo
  const clavePend=pend.map(f=>f.id+(f.lectura?"L":"")+(f.lecturaError?"E":"")).join(",");
  useEffect(()=>{procesarColaLecturas(pend,recargar,avisar);},[clavePend]);
  const maqDe=(id)=>(data.maquinas||[]).find(m=>m.id===id)||null;
  const MS=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  const cuando=(f)=>{const p=String(f.fecha||"").split("-");return p.length===3?(+p[2])+" "+MS[(+p[1])-1]+" "+p[0]+" · "+String(f.hora||"").slice(0,5):"";};

  const reintentar=async(f)=>{
    LECTURA_INTENTADA.delete(f.id);
    try{await supabase.from("fotos_maquina").update({lectura_error:null}).eq("id",f.id);}catch(_){/* nada */}
    if(recargar)await recargar(); // al llegar los datos nuevos, la cola vuelve a leerla
  };
  const actualizar=async()=>{if(!recargar)return;setActualizando(true);try{await recargar();}finally{setActualizando(false);}};
  const descartar=async(f)=>{
    setConfirmDel(null);setErrorDel("");
    try{
      const {error}=await supabase.from("fotos_maquina").delete().eq("id",f.id);
      if(error)throw error;
      Promise.resolve(supabase.storage.from("fotos-maquinas").remove([f.ruta])).catch(()=>{});
      if(recargar)await recargar();
    }catch(err){setErrorDel("No se pudo descartar la foto: "+(err.message||JSON.stringify(err)));}
  };

  // Leyendo una foto: se usa la misma pantalla de lectura (analizar, corregir y guardar)
  if(leyendo){
    return(
      <Planograma data={data} save={save} del={del} sesionUsuario={sesionUsuario} maqsFiltro={null}
        recargar={recargar} fotoInicial={leyendo} onTerminado={()=>setLeyendo(null)}/>
    );
  }

  const lista=vista==="pendientes"?pend:leidas;
  return(
    <div>
      <div style={{background:"#fffbf0",border:"1px solid rgba(245,158,11,.3)",borderRadius:10,padding:"11px 14px",fontSize:12,marginBottom:14,color:"var(--muted)"}}>
        <strong style={{color:"var(--accent)"}}>📷 Fotos por leer</strong> — Los abastecedores suben la foto de la máquina recargada y queda guardada. Mientras estés aquí, la IA va leyendo las fotos pendientes; al abrir una, el resultado ya está listo. Tú confirmas la máquina, corriges lo que haga falta y guardas.
      </div>

      <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginBottom:14}}>
        <div className="tabbar" style={{marginBottom:0}}>
        {[["pendientes","Pendientes ("+pend.length+")"],["leidas","Leídas ("+fotos.filter(f=>f.estado==="leida").length+")"]].map(([id,l])=>(
          <button key={id} className={`tab-pill${vista===id?" active":""}`} onClick={()=>setVista(id)}>{l}</button>
        ))}
        </div>
        {recargar&&<button className="btn btn-secondary btn-sm" onClick={actualizar} disabled={actualizando} style={{marginLeft:"auto"}}>{actualizando?"⏳ Actualizando...":"⟳ Actualizar"}</button>}
      </div>

      {errorDel&&<div style={{background:"rgba(239,68,68,.07)",border:"1px solid rgba(239,68,68,.3)",borderRadius:10,padding:"10px 14px",marginBottom:12,fontSize:12,color:"var(--red)"}}>⚠️ {errorDel}</div>}

      {lista.length===0
        ?<div className="section"><div style={{padding:32,textAlign:"center",color:"var(--muted)",fontSize:13}}>
            <div style={{fontSize:36,marginBottom:8}}>{vista==="pendientes"?"🎉":"📷"}</div>
            {vista==="pendientes"?"No hay fotos pendientes de leer.":"Todavía no hay fotos leídas."}
          </div></div>
        :<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:12}}>
          {lista.map(f=>{
            const m=maqDe(f.maquinaId);
            const est=f.lectura?"lista":LECTURA_EN_CURSO.has(f.id)?"leyendo":f.lecturaError?"error":"cola";
            return(
              <div key={f.id} className="section" style={{marginBottom:0}}>
                <img src={f.url} alt="Foto de la máquina" loading="lazy" onClick={()=>setZoomUrl(f.url)} style={{width:"100%",height:190,objectFit:"cover",cursor:"zoom-in",display:"block",background:"#f1f5f9"}}/>
                <div style={{padding:"12px 14px"}}>
                  <div style={{fontWeight:800,fontSize:14,marginBottom:2}}>{m?String(m.nombre||"").trim():<span style={{color:"var(--red)"}}>⚠️ Sin máquina asignada</span>}</div>
                  {m&&m.ubicacion&&<div style={{fontSize:11,color:"var(--muted)"}}>📍 {m.ubicacion}</div>}
                  <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>📅 {cuando(f)} · 👤 {String(f.usuarioNombre||"—").trim()}</div>
                  {f.estado==="leida"&&<div style={{fontSize:11,color:"var(--green)",marginTop:4}}>✅ Leída por {f.leidaPor||"—"}</div>}
                  {f.estado==="pendiente"&&(
                    <div style={{fontSize:11,marginTop:6,fontWeight:700,color:est==="lista"?"var(--green)":est==="error"?"var(--red)":"var(--accent)"}}>
                      {est==="lista"?"✅ Lectura lista · "+f.lectura.length+" selecciones":est==="leyendo"?"⏳ Leyendo con IA...":est==="error"?"⚠️ No se pudo leer automáticamente":"⏳ En cola para leer"}
                    </div>
                  )}
                  {f.estado==="pendiente"&&est==="error"&&<div style={{fontSize:10,color:"var(--muted)",marginTop:2,wordBreak:"break-word"}}>{String(f.lecturaError).slice(0,140)}</div>}
                  {f.estado==="pendiente"&&(
                    <div style={{display:"flex",gap:8,marginTop:10}}>
                      <button className="btn btn-primary btn-sm" style={{flex:1,justifyContent:"center"}} onClick={()=>setLeyendo(f)}>{est==="lista"?"📖 Revisar lectura":"🔍 Leer foto"}</button>
                      {est==="error"&&<button className="btn btn-secondary btn-sm" onClick={()=>reintentar(f)}>🔄 Reintentar</button>}
                      <button className="btn btn-danger btn-sm" title="Descartar" onClick={()=>setConfirmDel(f)}><Icon name="trash" size={12}/></button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      }

      {zoomUrl&&(
        <div onClick={()=>setZoomUrl(null)} style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:"rgba(0,0,0,.92)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:10,cursor:"zoom-out"}}>
          <img src={zoomUrl} alt="Foto de la máquina" style={{maxWidth:"100%",maxHeight:"100%",objectFit:"contain"}}/>
          <div style={{position:"absolute",top:14,right:18,color:"#fff",fontSize:13}}>✕ Cerrar</div>
        </div>
      )}
      {confirmDel&&<ConfirmDelete texto={"¿Descartar esta foto"+((maqDe(confirmDel.maquinaId)||{}).nombre?" de "+String(maqDe(confirmDel.maquinaId).nombre).trim():"")+"? No se podrá recuperar."} onConfirm={()=>descartar(confirmDel)} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MÓDULO: ALMACÉN DE REPUESTOS (administrador y almacenero)
// Piezas para reparar las máquinas: inventario, entradas, salidas (uso en máquina) y ajustes.
// ═══════════════════════════════════════════════════════════════════════════════
const CATS_REPUESTO=["Motores y espirales","Monedero y billetero","Placas y electrónica","Refrigeración","Pantalla y teclado","Mecánica y estructura","Cafetera","Otros"];
const MOTIVOS_REP={
  entrada:["Compra","Devolución de una máquina","Reparado y reingresado","Otro"],
  salida:["Reparación","Reemplazo por falla","Mantenimiento preventivo","Instalación nueva","Préstamo a técnico","Merma / dañado","Otro"],
  ajuste:["Conteo de inventario","Corrección de error","Otro"],
};
const TIPO_REP={entrada:{lbl:"Entrada",icon:"➕",cls:"green"},salida:{lbl:"Salida",icon:"➖",cls:"red"},ajuste:{lbl:"Ajuste",icon:"⚖️",cls:"blue"}};

function Repuestos({data,sesionUsuario=null,esAdmin=false,recargar=null}){
  const [vista,setVista]=useState("inventario"); // inventario | movimientos
  const [busqueda,setBusqueda]=useState("");
  const [catF,setCatF]=useState("");
  const [soloBajo,setSoloBajo]=useState(false);
  const [verInactivos,setVerInactivos]=useState(false);
  const FORM0={codigo:"",nombre:"",categoria:"Otros",unidad:"unid",minimo:"",ubicacion:"",costo:"",proveedor:"",notas:"",stockInicial:"",activo:true};
  const [modalRep,setModalRep]=useState(false);
  const [editando,setEditando]=useState(null);
  const [form,setForm]=useState(FORM0);
  const [errorRep,setErrorRep]=useState("");
  const [mov,setMov]=useState(null);       // {tipo, repuesto, cantidad, fecha, maquinaId, ticketId, motivo, nota, costo}
  const [errorMov,setErrorMov]=useState("");
  const [guardando,setGuardando]=useState(false);
  const [confirmDel,setConfirmDel]=useState(null);
  const [errorGen,setErrorGen]=useState("");
  const [mes,setMes]=useState(mesActual());
  const [movs,setMovs]=useState([]);
  const [cargandoMovs,setCargandoMovs]=useState(false);
  const [filtroTipo,setFiltroTipo]=useState("");
  const [busMov,setBusMov]=useState("");
  const [hist,setHist]=useState(null);     // {repuesto, movs|null, error}

  const hoy=ahoraLocal().fecha;
  const todos=data.repuestos||[];
  const activos=todos.filter(r=>r.activo!==false);
  const stockDe=(r)=>+r.stock||0;
  const esBajo=(r)=>stockDe(r)<=(+r.minimo||0);
  const maqNombre=(id,fb)=>{const m=(data.maquinas||[]).find(x=>x.id===id);return m?String(m.nombre||"").trim():(fb||"");};
  const repDe=(id)=>todos.find(r=>r.id===id)||null;

  // ── Resumen ──
  const agotados=activos.filter(r=>stockDe(r)<=0);
  const bajos=activos.filter(r=>stockDe(r)>0&&esBajo(r));
  const valorInv=activos.reduce((s,r)=>s+stockDe(r)*(+r.costo||0),0);

  // ── Inventario filtrado ──
  const q=busqueda.trim().toLowerCase();
  const lista=(verInactivos?todos:activos).filter(r=>{
    if(catF&&r.categoria!==catF)return false;
    if(soloBajo&&!esBajo(r))return false;
    if(q&&!((r.nombre||"")+" "+(r.codigo||"")+" "+(r.ubicacion||"")+" "+(r.proveedor||"")).toLowerCase().includes(q))return false;
    return true;
  }).sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||""));

  // ── Movimientos (se traen del servidor por mes) ──
  const rangoMes=(m)=>{const [y,mm]=m.split("-").map(Number);return [m+"-01",m+"-"+String(new Date(y,mm,0).getDate()).padStart(2,"0")];};
  const cargarMovs=async(m)=>{
    setCargandoMovs(true);
    const [ini,fin]=rangoMes(m||mes);
    const {data:rows,error}=await supabase.from("repuestos_movimientos").select("*").gte("fecha",ini).lte("fecha",fin).order("fecha",{ascending:false}).order("created_at",{ascending:false});
    if(error){setErrorGen("No se pudieron cargar los movimientos: "+(error.message||""));setMovs([]);}
    else{setErrorGen("");setMovs(toCamel(rows||[]));}
    setCargandoMovs(false);
  };
  useEffect(()=>{if(vista==="movimientos")cargarMovs(mes);},[vista,mes]);

  const abrirHistorial=async(r)=>{
    setHist({repuesto:r,movs:null,error:""});
    const {data:rows,error}=await supabase.from("repuestos_movimientos").select("*").eq("repuesto_id",r.id).order("created_at",{ascending:false}).limit(100);
    setHist({repuesto:r,movs:error?[]:toCamel(rows||[]),error:error?(error.message||"error"):""});
  };

  // ── Parámetros del registro de un movimiento (función de la base de datos: valida y actualiza el stock de una vez) ──
  const argsMov=(m)=>{
    const ahora=ahoraLocal();
    return {
      p_id:m.id,p_repuesto_id:m.repuestoId,p_tipo:m.tipo,p_cantidad:Math.round(+m.cantidad),
      p_fecha:m.fecha||ahora.fecha,p_hora:ahora.hora,
      p_maquina_id:m.maquinaId||null,p_maquina_nombre:m.maquinaId?maqNombre(m.maquinaId):null,
      p_ticket_id:m.ticketId||null,p_motivo:m.motivo||null,
      p_usuario_id:sesionUsuario?.id||null,p_usuario_nombre:sesionUsuario?.nombre||"",
      p_nota:m.nota?String(m.nota).trim():null,
      p_costo_unitario:(m.costo!==""&&m.costo!=null&&+m.costo>0)?+m.costo:null,
    };
  };

  // ── Crear / editar un repuesto ──
  const abrirNuevo=()=>{setForm(FORM0);setEditando(null);setErrorRep("");setModalRep(true);};
  const abrirEditar=(r)=>{
    setForm({codigo:r.codigo||"",nombre:r.nombre||"",categoria:r.categoria||"Otros",unidad:r.unidad||"unid",minimo:String(r.minimo??""),ubicacion:r.ubicacion||"",costo:String(r.costo??""),proveedor:r.proveedor||"",notas:r.notas||"",stockInicial:"",activo:r.activo!==false});
    setEditando(r);setErrorRep("");setModalRep(true);
  };
  const guardarRep=async()=>{
    if(!form.nombre.trim()){setErrorRep("Escribe el nombre del repuesto.");return;}
    setGuardando(true);setErrorRep("");
    try{
      const base={codigo:form.codigo.trim()||null,nombre:form.nombre.trim(),categoria:form.categoria,unidad:form.unidad.trim()||"unid",
        minimo:Math.max(0,parseInt(form.minimo,10)||0),ubicacion:form.ubicacion.trim()||null,costo:+form.costo||0,
        proveedor:form.proveedor.trim()||null,notas:form.notas.trim()||null,activo:form.activo};
      if(editando){
        const {error}=await supabase.from("repuestos").update(toSnake(base)).eq("id",editando.id);
        if(error)throw error;
      }else{
        const id=uid();
        const {error}=await supabase.from("repuestos").insert(toSnake({id,...base,stock:0}));
        if(error)throw error;
        const ini=parseInt(form.stockInicial,10)||0;
        if(ini>0){ // el stock inicial entra como un movimiento, para que el historial cuadre
          const {error:e2}=await supabase.rpc("mover_repuesto",argsMov({id:uid(),repuestoId:id,tipo:"entrada",cantidad:ini,motivo:"Stock inicial",costo:base.costo||""}));
          if(e2)throw e2;
        }
      }
      setModalRep(false);setEditando(null);
      if(recargar)await recargar();
    }catch(err){setErrorRep("No se pudo guardar: "+(err.message||JSON.stringify(err)));}
    finally{setGuardando(false);}
  };
  const eliminarRep=async(r)=>{
    setConfirmDel(null);
    const {error}=await supabase.from("repuestos").delete().eq("id",r.id);
    if(error){
      setErrorRep(/foreign key|violates/i.test(error.message||"")?"«"+r.nombre+"» ya tiene movimientos registrados, así que no se puede eliminar. Puedes desactivarlo (desmarca «Activo»).":"No se pudo eliminar: "+(error.message||""));
      return;
    }
    setModalRep(false);setEditando(null);setErrorGen("");
    if(recargar)await recargar();
  };

  // ── Entradas, salidas y ajustes ──
  const abrirMov=(tipo,r)=>{
    setMov({tipo,repuesto:r,cantidad:tipo==="ajuste"?String(stockDe(r)):"",fecha:hoy,maquinaId:"",ticketId:"",motivo:MOTIVOS_REP[tipo][0],nota:"",costo:tipo==="entrada"&&r.costo?String(r.costo):""});
    setErrorMov("");
  };
  const guardarMov=async()=>{
    const r=mov.repuesto;const actual=stockDe(r);const n=+mov.cantidad;
    if(mov.fecha>hoy){setErrorMov("La fecha no puede ser futura.");return;}
    if(mov.tipo==="ajuste"){
      if(mov.cantidad===""||isNaN(n)||n<0){setErrorMov("Escribe el conteo real (0 o más).");return;}
      if(Math.round(n)===actual){setErrorMov("El conteo es igual al stock actual: no hay nada que ajustar.");return;}
    }else{
      if(!n||n<=0){setErrorMov("Escribe una cantidad mayor a 0.");return;}
      if(mov.tipo==="salida"&&n>actual){setErrorMov("No hay suficiente stock: hay "+actual+" "+(r.unidad||"unid")+".");return;}
    }
    setGuardando(true);setErrorMov("");
    try{
      const {error}=await supabase.rpc("mover_repuesto",argsMov({id:uid(),repuestoId:r.id,tipo:mov.tipo,cantidad:n,fecha:mov.fecha,
        maquinaId:mov.tipo==="salida"?mov.maquinaId:"",ticketId:mov.tipo==="salida"?mov.ticketId:"",motivo:mov.motivo,nota:mov.nota,costo:mov.tipo==="entrada"?mov.costo:""}));
      if(error)throw error;
      setMov(null);
      if(recargar)await recargar();
      if(vista==="movimientos")await cargarMovs(mes);
    }catch(err){setErrorMov(err.message||"No se pudo registrar el movimiento");}
    finally{setGuardando(false);}
  };

  // ── Resumen de movimientos del mes ──
  const movsFiltrados=movs.filter(m=>{
    if(filtroTipo&&m.tipo!==filtroTipo)return false;
    if(busMov){const rp=repDe(m.repuestoId);const t=((rp?rp.nombre:"")+" "+(m.maquinaNombre||"")+" "+(m.motivo||"")+" "+(m.usuarioNombre||"")).toLowerCase();if(!t.includes(busMov.toLowerCase()))return false;}
    return true;
  });
  const unid=(tipo)=>movs.filter(m=>m.tipo===tipo).reduce((s,m)=>s+Math.abs(m.cantidad||0),0);
  const sal=movs.filter(m=>m.tipo==="salida");
  const costoSalidas=sal.reduce((s,m)=>s+(m.cantidad||0)*(+m.costoUnitario||0),0);
  const porMaq={};
  sal.forEach(m=>{const k=m.maquinaId||"_";const o=porMaq[k]||(porMaq[k]={nombre:m.maquinaId?(maqNombre(m.maquinaId,m.maquinaNombre)||"Máquina"):"Sin máquina (taller / almacén)",unid:0,costo:0});o.unid+=m.cantidad||0;o.costo+=(m.cantidad||0)*(+m.costoUnitario||0);});
  const rankMaq=Object.values(porMaq).sort((a,b)=>b.costo-a.costo);

  const MS=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  const cuando=(m)=>{const p=String(m.fecha||"").split("-");return p.length===3?(+p[2])+" "+MS[(+p[1])-1]+" · "+String(m.hora||"").slice(0,5):"";};
  const lblS={fontSize:10,fontWeight:700,color:"var(--muted)",textTransform:"uppercase"};
  const chip=(act)=>({padding:"6px 14px",borderRadius:20,fontSize:12,fontWeight:700,cursor:"pointer",border:"2px solid "+(act?"var(--accent)":"var(--border)"),background:act?"var(--accent)":"#fff",color:act?"#000":"var(--muted)"});
  const ticketsDisp=mov&&mov.tipo==="salida"?(data.tickets||[]).filter(t=>t.estado!=="Resuelto"&&(!mov.maquinaId||t.maquinaId===mov.maquinaId)):[];
  const movCant=mov?+mov.cantidad:0;

  return(
    <div>
      {/* Resumen */}
      <div className="cards" style={{marginBottom:14}}>
        <div className="card"><div className="card-label">Repuestos</div><div className="card-value amber">{activos.length}</div><div className="card-sub">{activos.reduce((s,r)=>s+stockDe(r),0)} unidades en total</div></div>
        <div className="card"><div className="card-label">Valor del inventario</div><div className="card-value green">{fmt(valorInv)}</div><div className="card-sub">al último costo</div></div>
        <div className="card" onClick={()=>{setVista("inventario");setSoloBajo(true);}} style={{cursor:"pointer"}}><div className="card-label">Stock bajo</div><div className="card-value amber">{bajos.length}</div><div className="card-sub">en o bajo su mínimo</div></div>
        <div className="card" onClick={()=>{setVista("inventario");setSoloBajo(true);}} style={{cursor:"pointer"}}><div className="card-label">Agotados</div><div className="card-value red">{agotados.length}</div><div className="card-sub">sin unidades</div></div>
      </div>

      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
        {[["inventario","📦 Inventario"],["movimientos","🔁 Movimientos"]].map(([id,l])=>(
          <button key={id} onClick={()=>setVista(id)} style={{padding:"9px 18px",borderRadius:10,border:"2px solid "+(vista===id?"var(--accent)":"var(--border)"),background:vista===id?"var(--accent)":"#fff",color:vista===id?"#000":"var(--muted)",fontWeight:700,fontSize:13,cursor:"pointer"}}>{l}</button>
        ))}
      </div>

      {errorGen&&<div style={{background:"rgba(239,68,68,.07)",border:"1px solid rgba(239,68,68,.3)",borderRadius:10,padding:"10px 14px",marginBottom:12,fontSize:12,color:"var(--red)"}}>⚠️ {errorGen}</div>}

      {/* ═══ INVENTARIO ═══ */}
      {vista==="inventario"&&(
        <div>
          <SearchBar value={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre, código, ubicación o proveedor..." total={activos.length} filtrado={lista.length}/>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:12,alignItems:"center"}}>
            <button onClick={()=>setCatF("")} style={chip(!catF)}>Todas</button>
            {CATS_REPUESTO.map(cat=><button key={cat} onClick={()=>setCatF(catF===cat?"":cat)} style={chip(catF===cat)}>{cat}</button>)}
            <button onClick={()=>setSoloBajo(s=>!s)} style={chip(soloBajo)}>⚠️ Solo stock bajo</button>
            <label style={{fontSize:11,color:"var(--muted)",display:"flex",alignItems:"center",gap:4,marginLeft:"auto",cursor:"pointer"}}><input type="checkbox" checked={verInactivos} onChange={e=>setVerInactivos(e.target.checked)}/> Ver desactivados</label>
          </div>
          <div className="section">
            <div className="section-header"><h3>Inventario de repuestos</h3><button className="btn btn-primary btn-sm" onClick={abrirNuevo}><Icon name="plus" size={13}/> Nuevo repuesto</button></div>
            <div className="table-wrap"><table>
              <thead><tr><th>Código</th><th>Repuesto</th><th>Categoría</th><th>Ubicación</th><th>Stock</th><th>Mínimo</th><th>Costo</th><th>Valor</th><th>Estado</th><th>Acciones</th></tr></thead>
              <tbody>
                {lista.length===0&&<tr><td colSpan={10} style={{padding:28,textAlign:"center",color:"var(--muted)"}}>{todos.length===0?"Aún no hay repuestos. Toca «Nuevo repuesto» para registrar el primero.":"Sin repuestos con este filtro"}</td></tr>}
                {lista.map(r=>{
                  const st=stockDe(r);const inactivo=r.activo===false;
                  return(
                    <tr key={r.id} style={inactivo?{opacity:.5}:null}>
                      <td style={{color:"var(--muted)",fontSize:12}}>{r.codigo||"—"}</td>
                      <td><strong>{r.nombre}</strong>{inactivo&&<span className="badge" style={{marginLeft:6,background:"rgba(100,116,139,.15)",color:"var(--muted)"}}>desactivado</span>}{r.proveedor&&<div style={{fontSize:10,color:"var(--muted)"}}>{r.proveedor}</div>}</td>
                      <td style={{fontSize:12}}>{r.categoria||"—"}</td>
                      <td style={{fontSize:12}}>{r.ubicacion?"📍 "+r.ubicacion:"—"}</td>
                      <td><span style={{fontSize:16,fontWeight:800,color:st<=0?"var(--red)":esBajo(r)?"var(--accent)":"var(--text)"}}>{st}</span> <span style={{fontSize:10,color:"var(--muted)"}}>{r.unidad||"unid"}</span></td>
                      <td style={{color:"var(--muted)"}}>{r.minimo||0}</td>
                      <td>{fmt(r.costo||0)}</td>
                      <td>{fmt(st*(+r.costo||0))}</td>
                      <td><span className={"badge "+(st<=0?"red":esBajo(r)?"amber":"green")}>{st<=0?"Agotado":esBajo(r)?"Stock bajo":"OK"}</span></td>
                      <td><div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                        {!inactivo&&<button className="btn btn-secondary btn-sm" title="Entrada (llegó stock)" onClick={()=>abrirMov("entrada",r)}>➕</button>}
                        {!inactivo&&<button className="btn btn-secondary btn-sm" title="Salida (uso en una máquina)" onClick={()=>abrirMov("salida",r)} disabled={st<=0}>➖</button>}
                        {!inactivo&&<button className="btn btn-secondary btn-sm" title="Ajuste de inventario" onClick={()=>abrirMov("ajuste",r)}>⚖️</button>}
                        <button className="btn btn-secondary btn-sm" title="Historial" onClick={()=>abrirHistorial(r)}>🕘</button>
                        <button className="btn btn-secondary btn-sm" title="Editar" onClick={()=>abrirEditar(r)}><Icon name="edit" size={12}/></button>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          </div>
        </div>
      )}

      {/* ═══ MOVIMIENTOS ═══ */}
      {vista==="movimientos"&&(
        <div>
          <div className="cards" style={{marginBottom:12}}>
            <div className="card"><div className="card-label">Entradas</div><div className="card-value green">{unid("entrada")}</div><div className="card-sub">unidades en {nombreMes(mes)}</div></div>
            <div className="card"><div className="card-label">Salidas</div><div className="card-value red">{unid("salida")}</div><div className="card-sub">unidades usadas</div></div>
            <div className="card"><div className="card-label">Costo de repuestos usados</div><div className="card-value amber">{fmt(costoSalidas)}</div><div className="card-sub">salidas del mes al costo</div></div>
          </div>
          {rankMaq.length>0&&(
            <div className="section" style={{marginBottom:12}}>
              <div className="section-header"><h3>🎰 Repuestos usados por máquina</h3></div>
              <div style={{padding:"10px 16px"}}>
                {rankMaq.map((o,k)=>(
                  <div key={k} style={{display:"flex",justifyContent:"space-between",gap:10,padding:"6px 0",borderBottom:"1px solid rgba(245,158,11,.1)",fontSize:13}}>
                    <span style={{fontWeight:600}}>{o.nombre}</span><span style={{color:"var(--muted)"}}>{o.unid} unid · <strong style={{color:"var(--text)"}}>{fmt(o.costo)}</strong></span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginBottom:12}}>
            <MesNav mes={mes} setMes={setMes}/>
            {[["","Todos"],["entrada","➕ Entradas"],["salida","➖ Salidas"],["ajuste","⚖️ Ajustes"]].map(([v,l])=><button key={v||"t"} onClick={()=>setFiltroTipo(v)} style={chip(filtroTipo===v)}>{l}</button>)}
            <input value={busMov} onChange={e=>setBusMov(e.target.value)} placeholder="Buscar repuesto, máquina, motivo..." style={{padding:"7px 12px",border:"1px solid rgba(245,158,11,.3)",borderRadius:8,fontSize:12,minWidth:210}}/>
          </div>
          <div className="section"><div className="table-wrap"><table>
            <thead><tr><th>Fecha</th><th>Repuesto</th><th>Tipo</th><th>Cantidad</th><th>Stock</th><th>Máquina</th><th>Motivo</th><th>Registró</th></tr></thead>
            <tbody>
              {cargandoMovs&&<tr><td colSpan={8} style={{padding:24,textAlign:"center",color:"var(--muted)"}}>⏳ Cargando movimientos...</td></tr>}
              {!cargandoMovs&&movsFiltrados.length===0&&<tr><td colSpan={8} style={{padding:24,textAlign:"center",color:"var(--muted)"}}>Sin movimientos en {nombreMes(mes)}</td></tr>}
              {!cargandoMovs&&movsFiltrados.map(m=>{
                const rp=repDe(m.repuestoId);const t=TIPO_REP[m.tipo]||TIPO_REP.ajuste;
                return(
                  <tr key={m.id}>
                    <td style={{fontSize:12,whiteSpace:"nowrap"}}>{cuando(m)}</td>
                    <td><strong>{rp?rp.nombre:"(eliminado)"}</strong></td>
                    <td><span className={"badge "+t.cls}>{t.icon} {t.lbl}</span></td>
                    <td style={{fontWeight:800,color:m.tipo==="salida"||m.cantidad<0?"var(--red)":"var(--green)"}}>{m.tipo==="salida"?"-":m.cantidad>0?"+":""}{m.cantidad}</td>
                    <td style={{fontSize:12,color:"var(--muted)"}}>{m.stockAntes} → <strong style={{color:"var(--text)"}}>{m.stockDespues}</strong></td>
                    <td style={{fontSize:12}}>{m.maquinaId?maqNombre(m.maquinaId,m.maquinaNombre):(m.maquinaNombre||"—")}</td>
                    <td style={{fontSize:12}}>{m.motivo||"—"}{m.ticketId&&<span style={{marginLeft:6,fontSize:10,color:"var(--accent)"}}>🔧 ticket</span>}{m.nota&&<div style={{fontSize:10,color:"var(--muted)"}}>{m.nota}</div>}</td>
                    <td style={{fontSize:12}}>{String(m.usuarioNombre||"—").trim()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table></div></div>
        </div>
      )}

      {/* ═══ Nuevo / editar repuesto ═══ */}
      {modalRep&&<div className="modal-overlay"><div className="modal">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>{editando?"Editar repuesto":"Nuevo repuesto"}</h3><CloseBtn onClick={()=>{setModalRep(false);setEditando(null);}}/></div>
        {editando&&<div className="edit-banner">✏️ Editando: <strong>{editando.nombre}</strong> · stock actual: <strong>{stockDe(editando)}</strong> (para cambiarlo usa ➕ ➖ ⚖️)</div>}
        <div className="form-row">
          <div className="form-group"><label>Nombre</label><input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} placeholder="Ej: Motor de espiral 12V"/></div>
          <div className="form-group"><label>Código (opcional)</label><input value={form.codigo} onChange={e=>setForm({...form,codigo:e.target.value})} placeholder="Ej: MOT-12"/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Categoría</label><select value={form.categoria} onChange={e=>setForm({...form,categoria:e.target.value})}>{CATS_REPUESTO.map(cat=><option key={cat} value={cat}>{cat}</option>)}</select></div>
          <div className="form-group"><label>Ubicación en el almacén</label><input value={form.ubicacion} onChange={e=>setForm({...form,ubicacion:e.target.value})} placeholder="Ej: Estante B, caja 3"/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Stock mínimo</label><input type="number" min="0" value={form.minimo} onChange={e=>setForm({...form,minimo:e.target.value})} placeholder="0"/></div>
          <div className="form-group"><label>Costo unitario (S/)</label><input type="number" min="0" step="0.01" value={form.costo} onChange={e=>setForm({...form,costo:e.target.value})} placeholder="0.00"/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Unidad</label><input value={form.unidad} onChange={e=>setForm({...form,unidad:e.target.value})} placeholder="unid"/></div>
          <div className="form-group"><label>Proveedor</label>
            <input list="prov-repuestos" value={form.proveedor} onChange={e=>setForm({...form,proveedor:e.target.value})} placeholder="Opcional"/>
            <datalist id="prov-repuestos">{(data.proveedores||[]).map(p=><option key={p.id} value={p.nombre}/>)}</datalist>
          </div>
        </div>
        {!editando&&<div className="form-group"><label>Stock inicial (opcional)</label><input type="number" min="0" value={form.stockInicial} onChange={e=>setForm({...form,stockInicial:e.target.value})} placeholder="Cuántas unidades tienes hoy"/></div>}
        <div className="form-group"><label>Notas</label><input value={form.notas} onChange={e=>setForm({...form,notas:e.target.value})} placeholder="Compatibilidad, modelo de máquina, etc."/></div>
        {editando&&<label style={{display:"flex",alignItems:"center",gap:8,fontSize:13,marginBottom:10,cursor:"pointer"}}><input type="checkbox" checked={form.activo} onChange={e=>setForm({...form,activo:e.target.checked})}/> Activo (desmárcalo si ya no se usa; el historial se conserva)</label>}
        {errorRep&&<div style={{background:"rgba(239,68,68,.07)",border:"1px solid rgba(239,68,68,.3)",borderRadius:9,padding:"9px 12px",fontSize:12,color:"var(--red)",marginBottom:10}}>⚠️ {errorRep}</div>}
        <div className="modal-actions">
          {editando&&esAdmin&&<button className="btn btn-danger" style={{marginRight:"auto"}} onClick={()=>setConfirmDel(editando)}>🗑️ Eliminar</button>}
          <button className="btn btn-secondary" onClick={()=>{setModalRep(false);setEditando(null);}}>Cancelar</button>
          <button className="btn btn-primary" onClick={guardarRep} disabled={guardando||!form.nombre.trim()}>{guardando?"Guardando...":(editando?"Guardar cambios":"Guardar")}</button>
        </div>
      </div></div>}

      {/* ═══ Entrada / salida / ajuste ═══ */}
      {mov&&(()=>{
        const r=mov.repuesto;const actual=stockDe(r);const t=TIPO_REP[mov.tipo];
        const nuevo=mov.tipo==="entrada"?actual+(movCant||0):mov.tipo==="salida"?actual-(movCant||0):movCant;
        return(
          <div className="modal-overlay"><div className="modal" style={{maxWidth:460}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><h3 style={{margin:0}}>{t.icon} {mov.tipo==="entrada"?"Entrada de stock":mov.tipo==="salida"?"Salida (uso en máquina)":"Ajuste de inventario"}</h3><CloseBtn onClick={()=>setMov(null)}/></div>
            <div className="edit-banner"><strong>{r.nombre}</strong> · stock actual: <strong>{actual} {r.unidad||"unid"}</strong></div>
            <div className="form-row">
              <div className="form-group"><label>{mov.tipo==="ajuste"?"Conteo real (lo que hay ahora)":"Cantidad"}</label><input type="number" min="0" autoFocus value={mov.cantidad} onChange={e=>setMov({...mov,cantidad:e.target.value})} placeholder={mov.tipo==="ajuste"?"":"Ej: 4"}/></div>
              <div className="form-group"><label>Fecha</label><input type="date" max={hoy} value={mov.fecha} onChange={e=>setMov({...mov,fecha:e.target.value})}/></div>
            </div>
            {mov.tipo==="entrada"&&<div className="form-group"><label>Costo unitario pagado (S/) — opcional, actualiza el costo</label><input type="number" min="0" step="0.01" value={mov.costo} onChange={e=>setMov({...mov,costo:e.target.value})}/></div>}
            {mov.tipo==="salida"&&(
              <>
                <div className="form-group"><label>¿En qué máquina se usó?</label>
                  <select value={mov.maquinaId} onChange={e=>setMov({...mov,maquinaId:e.target.value,ticketId:""})}>
                    <option value="">— Sin máquina (taller / almacén) —</option>
                    {[...(data.maquinas||[])].filter(m=>m.activa).sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||"")).map(m=><option key={m.id} value={m.id}>{String(m.nombre||"").trim()}{m.ubicacion?" — "+m.ubicacion:""}</option>)}
                  </select>
                </div>
                <div className="form-group"><label>Ticket de mantenimiento (opcional)</label>
                  <select value={mov.ticketId} onChange={e=>setMov({...mov,ticketId:e.target.value})}>
                    <option value="">— Sin ticket —</option>
                    {ticketsDisp.map(tk=><option key={tk.id} value={tk.id}>{(tk.tipo||"Ticket")+": "+String(tk.descripcion||"").slice(0,50)+" ("+maqNombre(tk.maquinaId)+")"}</option>)}
                  </select>
                </div>
              </>
            )}
            <div className="form-group"><label>Motivo</label><select value={mov.motivo} onChange={e=>setMov({...mov,motivo:e.target.value})}>{MOTIVOS_REP[mov.tipo].map(m=><option key={m} value={m}>{m}</option>)}</select></div>
            <div className="form-group"><label>Nota (opcional)</label><input value={mov.nota} onChange={e=>setMov({...mov,nota:e.target.value})} placeholder="Detalle, quién lo pidió, etc."/></div>
            {mov.cantidad!==""&&!isNaN(movCant)&&<div className="info-box">{mov.tipo==="ajuste"?"Diferencia":"Nuevo stock"}: {mov.tipo==="ajuste"?<strong>{nuevo-actual>0?"+":""}{nuevo-actual}</strong>:<strong style={{color:nuevo<0?"var(--red)":"inherit"}}>{nuevo}</strong>} {mov.tipo==="ajuste"?"unidades":"→ quedará "+(r.unidad||"unid")}</div>}
            {errorMov&&<div style={{background:"rgba(239,68,68,.07)",border:"1px solid rgba(239,68,68,.3)",borderRadius:9,padding:"9px 12px",fontSize:12,color:"var(--red)",marginBottom:10}}>⚠️ {errorMov}</div>}
            <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setMov(null)}>Cancelar</button><button className="btn btn-primary" onClick={guardarMov} disabled={guardando}>{guardando?"Guardando...":"Registrar"}</button></div>
          </div></div>
        );
      })()}

      {/* ═══ Historial de un repuesto ═══ */}
      {hist&&(
        <div className="modal-overlay"><div className="modal" style={{maxWidth:620}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}><h3 style={{margin:0}}>🕘 Historial — {hist.repuesto.nombre}</h3><CloseBtn onClick={()=>setHist(null)}/></div>
          <div style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>Stock actual: <strong style={{color:"var(--text)"}}>{stockDe(repDe(hist.repuesto.id)||hist.repuesto)} {hist.repuesto.unidad||"unid"}</strong> · últimos 100 movimientos</div>
          {hist.movs===null?<div style={{padding:24,textAlign:"center",color:"var(--muted)"}}>⏳ Cargando...</div>
            :hist.error?<div style={{color:"var(--red)",fontSize:12}}>⚠️ {hist.error}</div>
            :hist.movs.length===0?<div style={{padding:24,textAlign:"center",color:"var(--muted)"}}>Sin movimientos todavía.</div>
            :<div style={{maxHeight:380,overflowY:"auto"}}>
              {hist.movs.map(m=>{const t=TIPO_REP[m.tipo]||TIPO_REP.ajuste;return(
                <div key={m.id} style={{display:"flex",justifyContent:"space-between",gap:10,padding:"8px 0",borderBottom:"1px solid rgba(245,158,11,.1)",fontSize:12}}>
                  <div><span className={"badge "+t.cls}>{t.icon} {t.lbl}</span> <strong>{m.tipo==="salida"?"-":m.cantidad>0?"+":""}{m.cantidad}</strong>
                    <div style={{color:"var(--muted)",marginTop:2}}>{m.motivo||""}{m.maquinaNombre?" · "+m.maquinaNombre:""}{m.nota?" · "+m.nota:""}</div></div>
                  <div style={{textAlign:"right",color:"var(--muted)",whiteSpace:"nowrap"}}>{cuando(m)}<div>{m.stockAntes} → {m.stockDespues} · {String(m.usuarioNombre||"—").trim()}</div></div>
                </div>);})}
            </div>}
          <div className="modal-actions"><button className="btn btn-secondary" onClick={()=>setHist(null)}>Cerrar</button></div>
        </div></div>
      )}

      {confirmDel&&<ConfirmDelete texto={'¿Eliminar el repuesto "'+confirmDel.nombre+'"? Solo se puede si no tiene movimientos.'} onConfirm={()=>eliminarRep(confirmDel)} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

// ─── NAVEGACIÓN ─────────────────────────────────────────────────────────────────
const ADMIN_NAV=[
  {section:"General"},
  {id:"dashboard",label:"Dashboard",icon:"chart"},
  {id:"cierreDia",label:"Cierre del día",icon:"bolt"},
  {id:"rentabilidad",label:"Rentabilidad",icon:"trend"},
  {id:"alertas",label:"Alertas de control",icon:"bolt"},
  {id:"flujoCaja",label:"Flujo de caja",icon:"money"},
  {id:"estadoResultados",label:"Estado de resultados",icon:"chart"},
  {id:"boletasDiarias",label:"Boletas diarias",icon:"money"},
  {id:"creditos",label:"Créditos bancarios",icon:"money"},
  {id:"pagosProgramados",label:"Pagos programados",icon:"money"},
  {id:"zonas",label:"Zonas",icon:"machine"},
  {id:"recomendaciones",label:"Recomendaciones",icon:"bolt"},
  {id:"horario",label:"Horario semanal",icon:"calendar"},
  {section:"Catálogo"},
  {id:"productos",label:"Productos y stock",icon:"product"},
  {id:"proveedores",label:"Proveedores",icon:"supplier"},
  {id:"adminListasPrecios",label:"Listas de precios",icon:"pricelist"},
  {section:"Operaciones"},
  {id:"maquinas",label:"Máquinas",icon:"machine"},
  {id:"stockMaquina",label:"Stock por máquina",icon:"layers"},
  {id:"planograma",label:"Foto de recarga de máquina",icon:"camera"},
  {id:"fechasAbastecimiento",label:"Fechas de abastecimiento",icon:"kit"},
  {id:"historialPlanogramas",label:"Historial de planogramas",icon:"layers"},
  {id:"fotosPorLeer",label:"Fotos por leer",icon:"camera"},
  {id:"lotes",label:"Lotes y proveedores",icon:"stock"},
  {id:"depositoPos",label:"Depósito POS",icon:"money"},
  {id:"conciliacionNiubiz",label:"Subir depósitos Niubiz",icon:"money"},
  {id:"costoPosProductos",label:"Costo POS por producto",icon:"money"},
  {id:"contratosPos",label:"Contratos POS",icon:"money"},
  {id:"ventas",label:"Ventas",icon:"chart"},
  {id:"cobranzas",label:"Cobranzas",icon:"money"},
  {id:"devolucionesClientes",label:"Devoluciones a clientes",icon:"money"},
  {id:"traslados",label:"Traslados",icon:"transfer"},
  {id:"devoluciones",label:"Devolución de productos",icon:"devolver"},
  {id:"sencillo",label:"Control de sencillo",icon:"coin"},
  {id:"abastecimiento",label:"Máquinas por abastecer",icon:"kit"},
  {id:"prekit",label:"Pre-Kit reposición",icon:"kit"},
  {id:"tickets",label:"Tickets mantenimiento",icon:"wrench"},
  {id:"repuestos",label:"Almacén de repuestos",icon:"stock"},
  {id:"gastos",label:"Salidas de efectivo",icon:"bolt"},
  {section:"Cafeteras"},
  {id:"cafeteras",label:"Control cafeteras",icon:"coffee"},
  {id:"ventasCafeteras",label:"Ventas cafeteras",icon:"chart"},
  {section:"Análisis"},
  {id:"ventasAtento",label:"Ventas Atento",icon:"chart"},
  {id:"reportes",label:"Reportes",icon:"trophy"},
  {section:"Administración"},
  {id:"gestionUsuarios",label:"Personal y usuarios",icon:"users"},{id:"gestionRoles",label:"Roles y permisos",icon:"lock"},
];
const ABASTECEDOR_NAV=[
  {section:"Mi día"},
  {id:"mihorario",label:"Mi horario",icon:"calendar"},
  {id:"planograma",label:"Foto de recarga de máquina",icon:"camera"},
  {section:"Operaciones"},
  {id:"stockMaquina",label:"Stock por máquina",icon:"layers"},
  {id:"cobranzas",label:"Cobranza",icon:"money"},
  {id:"devolucionesClientes",label:"Devoluciones a clientes",icon:"money"},
  {id:"devoluciones",label:"Devolución de productos",icon:"devolver"},
  {id:"sencillo",label:"Control de sencillo",icon:"coin"},
  {id:"abastecimiento",label:"Máquinas por abastecer",icon:"kit"},
  {id:"prekit",label:"Pre-Kit reposición",icon:"kit"},
  {id:"traslados",label:"Traslados",icon:"transfer"},
  {id:"tickets",label:"Tickets mantenimiento",icon:"wrench"},
  {section:"Cafeteras"},
  {id:"ventasCafeteras",label:"Ventas cafeteras",icon:"coffee"},
  {section:"Consultas"},
  {id:"ventas",label:"Ventas del día",icon:"chart"},
  {id:"listaPreciosCampo",label:"Lista de precios",icon:"pricelist"},
  {id:"stock",label:"Stock almacén",icon:"stock"},
];
const ALMACENERO_NAV=[
  {section:"Mi semana"},{id:"mihorario",label:"Mi horario",icon:"calendar"},
  {section:"Almacén"},{id:"repuestos",label:"Almacén de repuestos",icon:"stock"},
  {section:"Catálogo"},{id:"productos",label:"Productos y stock",icon:"product"},{id:"proveedores",label:"Proveedores",icon:"supplier"},
  {section:"Operaciones"},{id:"maquinas",label:"Máquinas",icon:"machine"},{id:"traslados",label:"Traslados",icon:"transfer"},
  {id:"devoluciones",label:"Devolución de productos",icon:"devolver"},
  {id:"fotosPorLeer",label:"Fotos por leer",icon:"camera"},
  {id:"lotes",label:"Lotes y proveedores",icon:"stock"},
];
const TITLES={
  dashboard:"Dashboard",pagosProgramados:"Pagos programados",rentabilidad:"Rentabilidad",flujoCaja:"Flujo de caja",estadoResultados:"Estado de resultados",zonas:"Zonas de operación",creditos:"Créditos bancarios",boletasDiarias:"Boletas diarias",alertas:"Alertas de control",horario:"Horario semanal",mapaMaquinas:"Mapa de máquinas",mihorario:"Mi horario",
  gastos:"Salidas de efectivo",productos:"Productos y stock",proveedores:"Proveedores",maquinas:"Máquinas",
  stock:"Stock almacén",traslados:"Traslados",ventas:"Ventas",cobranzas:"Cobranzas",
  precios:"Precios de venta",preciosEco:"Lista de precios económica",
  historialPlanogramas:"Historial de planogramas",fechasAbastecimiento:"Fechas de abastecimiento",lotes:"Lotes y proveedores",depositoPos:"Depósito POS",conciliacionNiubiz:"Subir depósitos Niubiz",costoPosProductos:"Costo POS por producto",contratosPos:"Contratos POS",abastecimiento:"Máquinas por abastecer",recomendaciones:"Recomendaciones",devoluciones:"Devolución de productos",devolucionesClientes:"Devoluciones a clientes",cierreDia:"Cierre del día",personal:"Personal",gestionUsuarios:"Gestión de usuarios",adminListasPrecios:"Listas de precios",listaPreciosCampo:"Lista de precios",cafeteras:"Control de cafeteras",ventasCafeteras:"Ventas de cafeteras",planograma:"Foto de recarga de máquina",fotosPorLeer:"Fotos por leer",repuestos:"Almacén de repuestos",ventasAtento:"Ventas Atento",gestionRoles:"Roles y permisos",sugerencias:"Sugerencias",stockMaquina:"Stock por máquina",sencillo:"Control de sencillo",tickets:"Tickets de mantenimiento",prekit:"Pre-Kit de reposición",reportes:"Reportes de ventas",
};
const ROL_ICONO={admin:"🔐",abastecedor:"🔧",almacenero:"🏭",undefined:"👤"};
const ROL_NOMBRE={admin:"Administrador",abastecedor:"Abastecedor",almacenero:"Almacenero"};

// ─── APP ──────────────────────────────────────────────────────────────────────────
// Módulos que puede ver un usuario: los de su rol base, o los de su rol personalizado si tiene uno
// ─── Menú agrupado (admin y almacenero): cada grupo reúne módulos relacionados como pestañas ───
const GRUPOS=[
  {id:"g_maquinas",label:"Máquinas",icon:"machine",hijos:[["maquinas","Lista"],["stockMaquina","Stock por máquina"]]},
  {id:"g_mantenimiento",label:"Mantenimiento",icon:"wrench",hijos:[["abastecimiento","Máquinas por abastecer"],["prekit","Pre-Kit reposición"],["tickets","Tickets de mantenimiento"]]},
  {id:"g_productos",label:"Productos",icon:"product",hijos:[["productos","Productos y stock"],["lotes","Lotes y proveedores"],["proveedores","Proveedores"],["adminListasPrecios","Listas de precios"]]},
  {id:"g_movimientos",label:"Movimientos",icon:"transfer",hijos:[["traslados","Traslados"],["devoluciones","Devolución de productos"]]},
  {id:"g_ventas",label:"Ventas",icon:"chart",hijos:[["ventas","Ventas"],["ventasAtento","Importar Atento"],["reportes","Reportes"]]},
  {id:"g_fotos",label:"Fotos de recarga",icon:"camera",hijos:[["planograma","Foto de recarga"],["fotosPorLeer","Fotos por leer"],["fechasAbastecimiento","Fechas de abastecimiento"],["historialPlanogramas","Historial de planogramas"]]},
  {id:"g_cobranzas",label:"Cobranzas",icon:"money",hijos:[["cobranzas","Cobranzas"],["sencillo","Control de sencillo"]]},
  {id:"g_pos",label:"POS",icon:"money",hijos:[["depositoPos","Depósito POS"],["contratosPos","Contratos POS"],["conciliacionNiubiz","Subir depósitos Niubiz"],["costoPosProductos","Costo POS por producto"]]},
  {id:"g_cafeteras",label:"Cafeteras",icon:"coffee",hijos:[["cafeteras","Control"],["ventasCafeteras","Ventas"]]},
  {id:"g_equipo",label:"Equipo",icon:"users",hijos:[["gestionUsuarios","Personal y usuarios"],["gestionRoles","Roles y permisos"]]},
];
const MENU_AGRUPADO=[
  {section:"Resumen",items:["mihorario","dashboard","rentabilidad","alertas","horario"]},
  {section:"Finanzas y control",items:["flujoCaja","estadoResultados","boletasDiarias","creditos","pagosProgramados","recomendaciones","cierreDia"]},
  {section:"Operaciones",items:["g_maquinas","g_mantenimiento"]},
  {section:"Almacén",items:["g_productos","g_movimientos","repuestos"]},
  {section:"Ventas y cobros",items:["g_ventas","g_fotos","g_cobranzas","g_pos","devolucionesClientes","gastos"]},
  {section:"Cafeteras",items:["g_cafeteras"]},
  {section:"Administración",items:["g_equipo","zonas"]},
];
function construirMenuAgrupado(navBase,idsOk){
  const hoja=(id)=>navBase.find(x=>x.id===id);
  const usados=new Set();const out=[];
  MENU_AGRUPADO.forEach(sec=>{
    const items=[];
    sec.items.forEach(it=>{
      const g=GRUPOS.find(x=>x.id===it);
      if(g){
        const hs=g.hijos.filter(([id])=>idsOk.includes(id)&&hoja(id));
        hs.forEach(([id])=>usados.add(id));
        if(hs.length>=2)items.push({grupo:g,hijos:hs});
        else if(hs.length===1)items.push({hoja:hoja(hs[0][0])});
      }else if(idsOk.includes(it)&&hoja(it)){usados.add(it);items.push({hoja:hoja(it)});}
    });
    if(items.length){out.push({section:sec.section});items.forEach(i=>out.push(i));}
  });
  const resto=navBase.filter(i=>i.id&&idsOk.includes(i.id)&&!usados.has(i.id));
  if(resto.length){out.push({section:"Otros"});resto.forEach(h=>out.push({hoja:h}));}
  return out;
}

const idsPermitidos=(rol,rolId,roles)=>idsPermitidos0(rol,rolId,roles).filter(id=>(id!=="creditos"&&id!=="pagosProgramados")||(rol==="admin"&&!rolId)); // Créditos bancarios: solo el administrador general
const idsPermitidos0=(rol,rolId,roles)=>{
  const base=rol==="admin"?ADMIN_NAV:rol==="almacenero"?ALMACENERO_NAV:ABASTECEDOR_NAV;
  const ids=base.filter(i=>i.id).map(i=>i.id);
  if(!rolId){
    // Rol base: su menú menos lo que el administrador desactivó. El Administrador siempre ve todo (no se puede quedar sin acceso).
    if(rol==="admin")return ids;
    const fila=(roles||[]).find(x=>x.id==="rol_"+rol);
    const ocultos=fila&&Array.isArray(fila.ocultos)?fila.ocultos:[];
    const visibles=ids.filter(id=>!ocultos.includes(id));
    return visibles.length?visibles:ids; // nunca dejar el menú vacío
  }
  const r=(roles||[]).find(x=>x.id===rolId);
  if(!r||!Array.isArray(r.modulos))return ids; // rol no encontrado: menú del rol base
  return ids.filter(id=>r.modulos.includes(id)||(id==="productos"&&r.modulos.includes("stock")));
};

function LectorFotosFondo({data,recargar}){
  const pend=((data&&data.fotosMaquina)||[]).filter(f=>f.estado==="pendiente");
  const clave=pend.map(f=>f.id+(f.lectura?"L":"")+(f.lecturaError?"E":"")).join(",");
  useEffect(()=>{
    setLecturaAviso((f,n)=>{const m=((data&&data.maquinas)||[]).find(x=>x.id===f.maquinaId);notificar("🤖 La IA leyó la foto"+(m?" de "+String(m.nombre).trim():"")+" ("+n+" selecciones). Revísala en Fotos por leer.");});
    if(pend.length)procesarColaLecturas(pend,recargar,null);
    return()=>setLecturaAviso(null);
  },[clave]);
  return null;
}
// Pantallas donde se registra o sube información: con "Todas las zonas" piden elegir primero una zona
const TABS_POR_ZONA=new Set(["stockMaquina","abastecimiento","prekit","tickets","productos","lotes","proveedores","adminListasPrecios","traslados","devoluciones","ventas","ventasAtento","planograma","fotosPorLeer","historialPlanogramas","fechasAbastecimiento","cobranzas","sencillo","cafeteras","ventasCafeteras","repuestos","devolucionesClientes","gastos"]);
function SelectorZona({zonas,maquinas,valor,onChange,permitidas}){
  const [abierto,setAbierto]=useState(false);
  const ref=useRef(null);
  useEffect(()=>{
    if(!abierto)return;
    const fuera=(e)=>{if(ref.current&&!ref.current.contains(e.target))setAbierto(false);};
    document.addEventListener("mousedown",fuera);document.addEventListener("touchstart",fuera);
    return()=>{document.removeEventListener("mousedown",fuera);document.removeEventListener("touchstart",fuera);};
  },[abierto]);
  const lista=zonas.filter(z=>!permitidas.length||permitidas.includes(z.nombre));
  const opciones=[...(permitidas.length?[]:[{id:"todas",nombre:"todas",titulo:"Todas las zonas",sub:maquinas.filter(m=>m.activa!==false).length+" máquinas activas",ico:"🌎"}]),
    ...lista.map(z=>({id:z.id,nombre:z.nombre,titulo:z.nombre,sub:maquinas.filter(m=>zonaDe(m)===z.nombre&&m.activa!==false).length+" máquinas activas"+(z.modelo==="tienda"?" · con minimarket":""),ico:z.modelo==="tienda"?"⛏️":"📍"}))];
  const act=opciones.find(o=>o.nombre===valor)||opciones[0];
  return(
    <div ref={ref} style={{padding:"8px 14px 4px",position:"relative"}}>
      <div style={{fontSize:9,fontWeight:700,color:"#64748b",textTransform:"uppercase",letterSpacing:".08em",marginBottom:5}}>Zona de operación</div>
      <button type="button" onClick={()=>setAbierto(a=>!a)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"9px 11px",borderRadius:10,background:"linear-gradient(135deg,#1a2235,#16202f)",border:"1px solid "+(abierto||valor!=="todas"?"var(--accent)":"#1e2d45"),boxShadow:abierto?"0 0 0 3px rgba(245,158,11,.15)":"none",cursor:"pointer",textAlign:"left",fontFamily:"inherit",transition:"all .15s"}}>
        <span style={{width:30,height:30,borderRadius:8,background:"rgba(245,158,11,.14)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>{act.ico}</span>
        <span style={{flex:1,minWidth:0}}><span style={{display:"block",color:"#f1f5f9",fontSize:13,fontWeight:700,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{act.titulo}</span><span style={{display:"block",color:"#64748b",fontSize:10,marginTop:1}}>{act.sub}</span></span>
        <span style={{color:"#64748b",fontSize:11,transform:abierto?"rotate(180deg)":"none",transition:"transform .15s"}}>▼</span>
      </button>
      {abierto&&<div style={{position:"absolute",left:14,right:14,top:"calc(100% - 2px)",zIndex:60,background:"#111a2b",border:"1px solid #243450",borderRadius:12,padding:6,boxShadow:"0 12px 30px rgba(0,0,0,.45)"}}>
        {opciones.map(o=>{const on=o.nombre===act.nombre;return(
          <button type="button" key={o.id} onClick={()=>{onChange(o.nombre);setAbierto(false);}} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"8px 9px",borderRadius:8,background:on?"rgba(245,158,11,.14)":"transparent",border:"none",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}} onMouseEnter={e=>{if(!on)e.currentTarget.style.background="rgba(255,255,255,.05)";}} onMouseLeave={e=>{if(!on)e.currentTarget.style.background="transparent";}}>
            <span style={{width:28,height:28,borderRadius:7,background:"rgba(255,255,255,.06)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0}}>{o.ico}</span>
            <span style={{flex:1,minWidth:0}}><span style={{display:"block",color:on?"var(--accent)":"#e2e8f0",fontSize:13,fontWeight:700}}>{o.titulo}</span><span style={{display:"block",color:"#64748b",fontSize:10}}>{o.sub}</span></span>
            {on&&<span style={{color:"var(--accent)",fontSize:14,fontWeight:800}}>✓</span>}
          </button>);})}
      </div>}
    </div>
  );
}
export default function App(){
  const{data:dataCruda,save,saveMulti,del,syncing,pausePolling,resumePolling,loadAll,errorCarga}=useFirebase();
  const [zona,setZonaSt]=useState(()=>{try{return localStorage.getItem("gamar_zona")||"todas";}catch(e){return "todas";}});
  const setZona=(z)=>{setZonaSt(z);try{localStorage.setItem("gamar_zona",z);}catch(e){}};
  const dataBruta=useMemo(()=>filtrarZona(dataCruda,zona),[dataCruda,zona]);
  // Si la zona guardada ya no existe (por ejemplo, cambió de nombre), se vuelve a "todas"
  useEffect(()=>{if(dataCruda&&Array.isArray(dataCruda.zonas)&&dataCruda.zonas.length&&zona!=="todas"&&!dataCruda.zonas.some(z=>z.nombre===zona))setZona("todas");},[dataCruda,zona]);
  setContratosPos(dataBruta?.contratosPos); // las tarifas del contrato quedan disponibles para todos los cálculos de esta pantalla
  // Las máquinas paradas no aparecen en ninguna lista salvo en la pantalla Máquinas. Los registros históricos aún pueden resolver su nombre (find cae a la lista completa).
  const data=useMemo(()=>{
    if(!dataBruta||!Array.isArray(dataBruta.maquinas))return dataBruta;
    const todas=dataBruta.maquinas;
    const act=todas.filter(m=>m.activa!==false);
    if(act.length===todas.length)return dataBruta;
    const lista=[...act];
    lista.find=(fn,t)=>Array.prototype.find.call(act,fn,t)||Array.prototype.find.call(todas,fn,t);
    const ids=new Set(act.map(m=>m.id));
    return{...dataBruta,maquinas:lista,cafeteras:(dataBruta.cafeteras||[]).filter(c=>!c.maquinaId||ids.has(c.maquinaId))};
  },[dataBruta]);
  const [usuario,setUsuario]=useState(()=>leerSesion()?.rol||null);
  const [tab,setTab]=useState(()=>leerSesion()?.tab||"dashboard");
  const [sidebarOpen,setSidebarOpen]=useState(false);
  const cerrar=()=>setSidebarOpen(false);
  const navegar=(id)=>{setTab(id);cerrar();};
  const [sesionUsuario,setSesionUsuario]=useState(()=>leerSesion()?.usuario||null);
  // Zonas a las que tiene acceso el usuario (vacío = todas). Se lee de su ficha actual para que un cambio del admin se aplique enseguida.
  const zonasPermitidas=(()=>{const u=(dataCruda?.usuarios||[]).find(x=>sesionUsuario&&x.id===sesionUsuario.id)||sesionUsuario;return String(u?.rol==="abastecedor"?(u?.zonas||""):"").split(",").map(x=>x.trim()).filter(Boolean);})();
  const zonasPermKey=zonasPermitidas.join("|");
  useEffect(()=>{if(dataCruda&&Array.isArray(dataCruda.zonas)&&zonasPermitidas.length&&!zonasPermitidas.includes(zona))setZona(zonasPermitidas[0]);},[dataCruda,zona,zonasPermKey]);
  const [vistaLotes,setVistaLotes]=useState(null);
  const [bannerVencOculto,setBannerVencOculto]=useState(false);
  const [bannerCredOculto,setBannerCredOculto]=useState(false);
  const [bannerPagosOculto,setBannerPagosOculto]=useState(false);
  const [bannerVentasOculto,setBannerVentasOculto]=useState(false);
  const [bannerAbastOculto,setBannerAbastOculto]=useState(false);
  useEffect(()=>{if(tab!=="lotes")setVistaLotes(null);},[tab]);
  const [fotoPendiente,setFotoPendiente]=useState(null); // máquina recién recargada: se ofrece subir su foto
  const [maqFotoPre,setMaqFotoPre]=useState(null);       // máquina ya elegida al abrir "Foto de recarga"
  const cerrarSesion=()=>{borrarSesion();setUsuario(null);setSesionUsuario(null);};
  // Mientras haya uso se renueva la sesión; sin uso por 3 horas se cierra sola
  useEffect(()=>{
    if(!usuario)return;
    let ult=0;
    const marcar=()=>{const n=Date.now();if(n-ult>30000){ult=n;guardarSesion({});}};
    const evs=["click","keydown","touchstart","mousemove","scroll"];
    evs.forEach(e=>window.addEventListener(e,marcar,{passive:true}));
    const revisar=()=>{if(!leerSesion())cerrarSesion();};
    const iv=setInterval(revisar,60000);
    document.addEventListener("visibilitychange",revisar);
    guardarSesion({});
    return()=>{evs.forEach(e=>window.removeEventListener(e,marcar));clearInterval(iv);document.removeEventListener("visibilitychange",revisar);};
  },[usuario]);
  useEffect(()=>{if(usuario)guardarSesion({tab});},[tab,usuario]);

  // Máquinas asignadas hoy — calculado siempre (antes de cualquier return)
  const maqsAsignadasHoy=(()=>{
    if(!sesionUsuario||!data)return null;
    if(usuario!=="abastecedor")return null; // administrador y almacenero ven todas las máquinas
    const de=["domingo","lunes","martes","miercoles","jueves","viernes","sabado"];
    const da=de[new Date().getDay()];
    const h=data.horario||{};
    const asig=h[da]?.asignaciones?.[sesionUsuario.id];
    if(asig?.maquinas?.length>0)return asig.maquinas;
    const old_maqs=h[da]?.maquinas||[];
    const old_coms=h[da]?.comentarios||{};
    return old_maqs.filter(mid=>{const uid2=old_coms[mid+"-usuario"];return !uid2||uid2===sesionUsuario.id;});
  })();

  // Mantiene al día el rol del usuario (si el admin lo cambia) y evita quedar en una pantalla que su rol no incluye
  useEffect(()=>{
    if(!data||!usuario||!sesionUsuario)return;
    const vivo=(data.usuarios||[]).find(u=>u.id===sesionUsuario.id);
    if(sesionUsuario.id!=="u_admin"&&(data.usuarios||[]).length>0&&(!vivo||vivo.activo===false)){cerrarSesion();return;}
    if(vivo&&vivo.rol&&vivo.rol!==usuario){setUsuario(vivo.rol);guardarSesion({rol:vivo.rol});return;}
    const rolId=vivo?vivo.rolId:sesionUsuario.rolId;
    const ids=idsPermitidos(vivo?vivo.rol:usuario,rolId,data.roles);
    if(ids.length&&!ids.includes(tab))setTab(ids[0]);
  },[data,usuario,tab,sesionUsuario]);

  if(!data)return(<><style>{css}</style><div className="loading"><div className="spinner"><Icon name="spin" size={42}/></div><p>Conectando con la base de datos...</p>{errorCarga&&<div style={{marginTop:14,textAlign:"center",fontSize:12,color:"#f59e0b",maxWidth:340}}>⚠️ {errorCarga}<br/>Reintentando solo… <button className="btn btn-secondary btn-sm" style={{marginTop:8}} onClick={()=>loadAll(true)}>Reintentar ahora</button></div>}</div></>);
  // Link de registro ?registro=TOKEN
  const urlParams=new URLSearchParams(window.location.search);
  const regToken=urlParams.get("registro");
  if(regToken){
    const uReg=(data.usuarios||[]).find(u=>u.token===regToken&&!u.password);
    if(uReg)return(<><style>{css}</style><RegistroScreen usuario={uReg} onRegistrado={async(pass)=>{await save("usuarios",uReg.id,{...uReg,password:pass,token:null});}}/></>);
    return(<><style>{css}</style><div className="login-screen"><div className="login-card"><div style={{textAlign:"center",padding:20}}><div style={{fontSize:40,marginBottom:12}}>⚠️</div><p style={{color:"#64748b"}}>Link inválido o ya usado.</p></div></div></div></>);
  }
  if(!usuario)return(<><style>{css}</style><LoginScreen usuarios={data?.usuarios||[]} onLogin={(info)=>{
    const rol=info.usuario.rol;
    setUsuario(rol);setSesionUsuario(info.usuario);
    {const {password:_pw,token:_tk,...seguro}=info.usuario;guardarSesion({rol,usuario:seguro});}
    // Pantalla inicial: la de su rol, o el primer módulo permitido si su rol personalizado no la incluye
    const inicial=rol==="admin"?"dashboard":rol==="almacenero"?"productos":"mihorario";
    const ids=idsPermitidos(rol,info.usuario.rolId,data.roles);
    setTab(ids.length&&!ids.includes(inicial)?ids[0]:inicial);
  }}/></>);
  const esAdmin=usuario==="admin";
  const esAbastecedor=usuario==="abastecedor";
  const esAlmacenero=usuario==="almacenero";
  // Menú según el rol (usa el usuario "en vivo", no la copia del inicio de sesión)
  const usuarioVivo=(data.usuarios||[]).find(u=>u.id===sesionUsuario?.id);
  const rolIdActual=usuarioVivo?usuarioVivo.rolId:sesionUsuario?.rolId;
  const idsOk=idsPermitidos(usuario,rolIdActual,data.roles);
  const navBase=esAdmin?ADMIN_NAV:esAlmacenero?ALMACENERO_NAV:ABASTECEDOR_NAV;
  const navFiltrado=navBase.filter(item=>item.section||idsOk.includes(item.id));
  // sin títulos de sección vacíos
  const nav=navFiltrado.filter((item,k)=>!item.section||(navFiltrado[k+1]&&!navFiltrado[k+1].section));
  // Al guardar el stock de una máquina (= recarga) se ofrece subir la foto de ESA máquina
  const alRecargar=(mid,fechaReg)=>{
    if(!idsOk.includes("planograma"))return;
    const hoyL=ahoraLocal().fecha;
    if(fechaReg!==hoyL&&fechaReg!==today())return; // solo recargas de hoy
    const yaFoto=(data.planogramas||[]).some(p=>p.maquinaId===mid&&p.fecha===hoyL)||(data.fotosMaquina||[]).some(f=>f.maquinaId===mid&&f.fecha===hoyL);
    if(!yaFoto)setFotoPendiente(mid);
  };
  const nFotosPend=(data.fotosMaquina||[]).filter(f=>f.estado==="pendiente").length;
  const menu=(esAdmin||esAlmacenero)?construirMenuAgrupado(navBase,idsOk):nav.map(i=>i.section?{section:i.section}:{hoja:i});
  const grupoActual=(menu.find(i=>i.grupo&&i.hijos.some(([id])=>id===tab))||{}).grupo||null;
  const hijosActual=grupoActual?(menu.find(i=>i.grupo===grupoActual).hijos):[];
  const nombreUsuario=sesionUsuario?.nombre||ROL_NOMBRE[usuario]||usuario;
  const rolUsuario=sesionUsuario?.rol||usuario;
  const dateStr=new Date().toLocaleDateString("es-PE",{weekday:"short",day:"numeric",month:"short"});
  const RC=()=>{
    // Wrap save to auto-pause/resume polling
    const saveWrapped=async(col,id,val)=>{pausePolling();try{if(zona!=="todas"&&ZONA_COLS.includes(col)&&val&&typeof val==="object"&&!val.zona)val={...val,zona};
      else if(zona==="todas"&&col==="depositosPos"&&val&&typeof val==="object"&&!val.zona)val={...val,zona:"General"};
      await save(col,id,val);}finally{setTimeout(resumePolling,2000);}};
    const delWrapped=async(col,id)=>{pausePolling();try{await del(col,id);}finally{setTimeout(resumePolling,2000);}};
    if(zona==="todas"&&(dataCruda?.zonas||[]).length>1&&TABS_POR_ZONA.has(tab)){
      const zs=(dataCruda.zonas||[]).filter(z=>!zonasPermitidas.length||zonasPermitidas.includes(z.nombre));
      return(<div className="section" style={{maxWidth:560,margin:"40px auto",textAlign:"center",padding:"32px 24px"}}>
        <div style={{fontSize:40,marginBottom:10}}>📍</div>
        <h3 style={{margin:"0 0 8px"}}>Elige una zona para trabajar aquí</h3>
        <div style={{fontSize:13,color:"var(--muted)",lineHeight:1.6,marginBottom:18}}>Con <strong>Todas las zonas</strong> solo se pueden ver los resúmenes. Para subir reportes, registrar ventas, productos, cobranzas o gastos, entra primero a la zona donde corresponde.</div>
        <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap"}}>{zs.map(z=><button key={z.id} className="btn btn-primary" onClick={()=>setZona(z.nombre)}>{z.modelo==="tienda"?"⛏️":"📍"} Entrar a {z.nombre}</button>)}</div>
      </div>);
    }
    switch(tab){
    case "dashboard":    return <Dashboard data={data} recargar={()=>loadAll(true)}/>;
    case "cierreDia":    return <CierreDia data={data}/>;
    case "personal":     return <Personal data={data} save={saveWrapped} del={delWrapped}/>;
    case "gestionUsuarios": return <GestionUsuarios data={data} save={saveWrapped} del={delWrapped}/>;
    case "gestionRoles":    return <GestionRoles data={data} save={saveWrapped} del={delWrapped}/>;
    case "adminListasPrecios": return <AdminListasPrecios data={data} save={saveWrapped} del={delWrapped}/>;
    case "cafeteras":    return <Cafeteras data={data} save={saveWrapped} del={delWrapped} esAdmin={esAdmin}/>;
    case "ventasCafeteras": return <VentasCafeteras data={data} save={saveWrapped} del={delWrapped} esAdmin={esAdmin} sesionUsuario={sesionUsuario} maqsFiltro={maqsAsignadasHoy}/>;
    case "planograma": return <Planograma data={data} save={saveWrapped} del={delWrapped} sesionUsuario={sesionUsuario} maqsFiltro={maqsAsignadasHoy} maqInicial={maqFotoPre} onMaqInicialUsada={()=>setMaqFotoPre(null)} recargar={()=>loadAll(true)}/>;
    case "historialPlanogramas": return <HistorialPlanogramas data={data}/>;
    case "fechasAbastecimiento": return <FechasAbastecimiento data={data}/>;
    case "lotes": return <LotesProveedores data={data} sesionUsuario={sesionUsuario} esAdmin={esAdmin} recargar={()=>loadAll(true)} vistaInicial={vistaLotes}/>;
    case "depositoPos": return <DepositoPOS data={data} save={saveWrapped} del={delWrapped} sesionUsuario={sesionUsuario} dataAll={dataCruda}/>;
    case "costoPosProductos": return <CostoPosProductos data={data}/>;
    case "conciliacionNiubiz": return <ConciliacionNiubiz data={data} save={saveWrapped} del={delWrapped} sesionUsuario={sesionUsuario} dataAll={dataCruda}/>;
    case "contratosPos": return <ContratosPOS data={data} save={saveWrapped} del={delWrapped}/>;
    case "repuestos": return <Repuestos data={data} sesionUsuario={sesionUsuario} esAdmin={esAdmin} recargar={()=>loadAll(true)}/>;
    case "fotosPorLeer": return <FotosPorLeer data={data} save={saveWrapped} del={delWrapped} sesionUsuario={sesionUsuario} recargar={()=>loadAll(true)}/>;
    case "ventasAtento": return <VentasAtento data={data} save={saveWrapped} del={delWrapped} sesionUsuario={sesionUsuario} recargar={()=>loadAll(true)}/>;
    case "listaPreciosCampo": return <ListaPreciosCampo data={data} maqsFiltro={maqsAsignadasHoy}/>;
    case "recomendaciones": return <Recomendaciones data={data} save={saveWrapped} sesionUsuario={sesionUsuario}/>;
    case "alertas": return <AlertasControl data={data}/>;
    case "boletasDiarias": return <BoletasDiarias data={data} dataAll={dataCruda} save={saveWrapped} del={delWrapped} sesionUsuario={sesionUsuario}/>;
    case "pagosProgramados": return esAdmin?<PagosProgramados data={dataCruda} save={saveWrapped} del={delWrapped}/>:null;
    case "creditos":     return esAdmin?<CreditosBancarios data={dataCruda} save={saveWrapped} del={delWrapped} sesionUsuario={sesionUsuario}/>:null;
    case "zonas":        return <Zonas data={dataCruda} dataZ={data} save={saveWrapped} setZona={setZona}/>;
    case "estadoResultados": return <EstadoResultados data={data}/>;
    case "flujoCaja": return <FlujoCaja data={data} save={saveWrapped} del={delWrapped} sesionUsuario={sesionUsuario}/>;
    case "rentabilidad": return <Rentabilidad data={data} maqsFiltro={maqsAsignadasHoy} recargar={()=>loadAll(true)}/>;
    case "horario":      return <HorarioAdmin data={data} save={saveWrapped}/>;
    case "mapaMaquinas": return <MapaMaquinas data={data} save={saveWrapped}/>;
    case "mihorario":    return <MiHorario data={data} save={saveWrapped} puedeComentarMaq={esAbastecedor||esAdmin} sesionUsuario={sesionUsuario}/>;
    case "gastos":       return <GastosAdicionales data={data} save={saveWrapped} del={delWrapped} sesionUsuario={sesionUsuario}/>;
    case "productos":    return <Productos data={data} save={saveWrapped} del={delWrapped} soloEditar={esAlmacenero} esAdmin={esAdmin} recargar={()=>loadAll(true)} usuarioNombre={sesionUsuario?.nombre||""}/>;
    case "precios":      return <ListaPrecios data={data}/>;
    case "proveedores":  return <Proveedores data={data} save={saveWrapped} del={delWrapped} soloEditar={esAlmacenero}/>;
    case "maquinas":     return <Maquinas data={dataBruta} save={saveWrapped} del={delWrapped} esAdmin={esAdmin} esAbastecedor={esAbastecedor} soloEditar={esAlmacenero}/>;
    case "stock":        return <Stock data={data} save={saveWrapped} del={delWrapped} soloLectura={esAbastecedor||!esAdmin} esAdmin={esAdmin}/>;
    case "traslados":    return <Traslados data={data} save={saveWrapped} saveMulti={async(...args)=>{pausePolling();try{await saveMulti(...args);}finally{setTimeout(resumePolling,2000);}}} del={delWrapped} usuario={nombreUsuario} esAdmin={esAdmin} soloLectura={false} recargar={()=>loadAll(true)}/>;
    case "ventas":       return <Ventas data={data} save={saveWrapped} del={delWrapped} esAdmin={esAdmin} soloLectura={esAbastecedor}/>;
    case "cobranzas":    return <Cobranzas data={data} save={saveWrapped} del={delWrapped} usuario={nombreUsuario} esAdmin={esAdmin} maqsFiltro={maqsAsignadasHoy} sesionUsuario={sesionUsuario}/>;
    case "preciosEco":   return <ListaPreciosEco data={data}/>;
    case "abastecimiento": return <Abastecimiento data={data} save={saveWrapped} sesionUsuario={sesionUsuario}/>;
    case "devolucionesClientes": return <DevolucionesClientes data={data} save={saveWrapped} del={delWrapped} esAdmin={esAdmin} maqsFiltro={maqsAsignadasHoy} sesionUsuario={sesionUsuario}/>;
    case "devoluciones": return <Devoluciones data={data} maqsFiltro={maqsAsignadasHoy} sesionUsuario={sesionUsuario} save={saveWrapped} del={delWrapped} soloLectura={esAlmacenero} esAdmin={esAdmin} puedeEditar={esAdmin||esAbastecedor}/>;
    case "stockMaquina":  return <StockMaquina data={data} save={saveWrapped} del={delWrapped} soloLectura={false} maqsFiltro={maqsAsignadasHoy} sesionUsuario={sesionUsuario} onRecargaGuardada={alRecargar}/>;
    case "sencillo":      return <ControlSencillo data={data} save={saveWrapped} del={delWrapped} esAdmin={esAdmin} sesionUsuario={sesionUsuario}/>;
    case "tickets":      return <Tickets data={data} save={saveWrapped} del={delWrapped} esAdmin={esAdmin}/>;
    case "prekit":       return <PreKit data={data} maqsFiltro={maqsAsignadasHoy}/>;
    case "reportes":     return <Reportes data={data}/>;
    case "sugerencias":  return <Sugerencias data={data} save={saveWrapped} del={delWrapped} soloLectura={esAlmacenero}/>;
    default: return null;
  }};
  return(
    <><style>{css}</style>
    <div className="app">
      <ToastHost/>
      {(esAdmin||esAlmacenero)&&data&&<LectorFotosFondo data={data} recargar={()=>loadAll(true)}/>}
      <div className={`sidebar-overlay ${sidebarOpen?"open":""}`} onClick={cerrar}/>
      <aside className={`sidebar ${sidebarOpen?"open":""}`}>
        <div className="sidebar-logo">
          <Logo/>
          <button style={{background:"none",border:"none",color:"var(--muted)",cursor:"pointer",padding:4,display:"flex"}} onClick={cerrar}><Icon name="close" size={18}/></button>
        </div>
        {(dataCruda?.zonas||[]).length>1&&zonasPermitidas.length!==1&&<SelectorZona zonas={dataCruda.zonas} maquinas={dataCruda.maquinas||[]} valor={zona} onChange={setZona} permitidas={zonasPermitidas}/>}
        {zonasPermitidas.length===1&&<div style={{padding:"8px 14px 2px",fontSize:12,color:"#f1f5f9",fontWeight:600}}>📍 Zona: {zonasPermitidas[0]}</div>}
        <div className="sidebar-role">{ROL_ICONO[rolUsuario]||ROL_ICONO[usuario]} <span style={{display:"flex",flexDirection:"column",gap:1}}><strong style={{color:"#e2e8f0",fontSize:12}}>{nombreUsuario}</strong><span style={{color:"#64748b",fontSize:10,textTransform:"capitalize"}}>{rolUsuario}</span></span></div>
        <nav className="nav">
          {menu.map((item,i)=>item.section
            ?<div key={"s"+i} className="nav-section">{item.section}</div>
            :item.grupo
            ?<div key={item.grupo.id} className={`nav-item ${grupoActual===item.grupo?"active":""}`} onClick={()=>navegar(grupoActual===item.grupo?tab:item.hijos[0][0])}><Icon name={item.grupo.icon} size={15}/>{item.grupo.label}{item.hijos.some(([id])=>id==="fotosPorLeer")&&nFotosPend>0&&<span style={{marginLeft:8,background:"var(--accent)",color:"#000",borderRadius:10,padding:"1px 7px",fontSize:10,fontWeight:800}}>{nFotosPend}</span>}</div>
            :<div key={item.hoja.id} className={`nav-item ${tab===item.hoja.id?"active":""}`} onClick={()=>navegar(item.hoja.id)}><Icon name={item.hoja.icon} size={15}/>{item.hoja.label}{item.hoja.id==="fotosPorLeer"&&nFotosPend>0&&<span style={{marginLeft:8,background:"var(--accent)",color:"#000",borderRadius:10,padding:"1px 7px",fontSize:10,fontWeight:800}}>{nFotosPend}</span>}</div>
          )}
        </nav>
        <div className="logout-btn" onClick={cerrarSesion}><Icon name="logout" size={15}/> Cerrar sesión</div>
      </aside>
      <main className="main">
        <div className="topbar">
          <button className="hamburger" onClick={()=>setSidebarOpen(true)}><Icon name="menu" size={22}/></button>
          <h1>{grupoActual?grupoActual.label:TITLES[tab]}</h1>
          <span className="topbar-date">{dateStr}</span>
        </div>
        <div className="content">
          {grupoActual&&<div className="tabbar">
            {hijosActual.map(([id,lbl])=>(
              <button key={id} className={`tab-pill${tab===id?" active":""}`} onClick={()=>setTab(id)}>{lbl}{id==="fotosPorLeer"&&nFotosPend>0&&<span className="tab-badge">{nFotosPend}</span>}</button>
            ))}
          </div>}
          {esAdmin&&!bannerPagosOculto&&tab!=="pagosProgramados"&&(()=>{
            const pa=pagosEnAlerta(dataCruda);if(!pa.length)return null;
            const venc=pa.filter(a=>a.dias<0).length;
            return(<div style={{background:venc?"rgba(239,68,68,.1)":"rgba(245,158,11,.1)",border:`1px solid ${venc?"rgba(239,68,68,.35)":"rgba(245,158,11,.4)"}`,borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
              <span style={{flex:1,minWidth:200}}>🔔 <strong>{pa.length}</strong> pago(s) por hacer{venc>0&&<> — <strong style={{color:"var(--red)"}}>{venc} vencido(s)</strong></>}. Próximo: <strong>{pa[0].concepto}</strong> · {fechaDMY(pa[0].fechaVenc)} · S/ {(+pa[0].monto||0).toFixed(2)}.</span>
              <button className="btn btn-primary btn-sm" onClick={()=>setTab("pagosProgramados")}>Ver pagos</button>
              <button className="btn btn-secondary btn-sm" onClick={()=>setBannerPagosOculto(true)}>Ocultar</button>
            </div>);
          })()}
          {esAdmin&&!bannerCredOculto&&tab!=="creditos"&&(()=>{
            const ca=cuotasEnAlerta(dataCruda,7);if(!ca.length)return null;
            const venc=ca.filter(a=>a.dias<0).length;
            return(<div style={{background:venc?"rgba(239,68,68,.1)":"rgba(245,158,11,.1)",border:`1px solid ${venc?"rgba(239,68,68,.35)":"rgba(245,158,11,.4)"}`,borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
              <span style={{flex:1,minWidth:200}}>💳 <strong>{ca.length}</strong> cuota(s) de créditos por pagar{venc>0&&<> — <strong style={{color:"var(--red)"}}>{venc} vencida(s)</strong></>}. Próxima: {fechaDMY(ca[0].fechaVenc)} · S/ {(+ca[0].monto||0).toFixed(2)}.</span>
              <button className="btn btn-primary btn-sm" onClick={()=>setTab("creditos")}>Ver créditos</button>
              <button className="btn btn-secondary btn-sm" onClick={()=>setBannerCredOculto(true)}>Ocultar</button>
            </div>);
          })()}
          {(esAdmin||esAlmacenero)&&idsOk.includes("lotes")&&!bannerVencOculto&&(()=>{
            const al=alertasVencimiento(data,diasAvisoVenc());
            if(!al.length)return null;
            const venc=al.filter(a=>a.dias<0).length;
            return(
              <div style={{background:venc?"rgba(239,68,68,.1)":"rgba(245,158,11,.1)",border:`1px solid ${venc?"rgba(239,68,68,.35)":"rgba(245,158,11,.4)"}`,borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
                <span style={{flex:1,minWidth:200}}>⏰ <strong>{al.length}</strong> producto(s) vencen pronto o ya vencieron{venc>0&&<> — <strong style={{color:"var(--red)"}}>{venc} ya vencido(s)</strong></>}. Retíralos.</span>
                <button className="btn btn-primary btn-sm" onClick={()=>{setVistaLotes("vencer");setTab("lotes");}}>Ver lista</button>
                <button className="btn btn-secondary btn-sm" onClick={()=>setBannerVencOculto(true)}>Ocultar</button>
              </div>);
          })()}
          {idsOk.includes("abastecimiento")&&!bannerAbastOculto&&(()=>{
            const rl=estimarRecargas(data,leerCfgRecarga());
            const ur=rl.filter(r=>r.nivel==="urgente"),pr=rl.filter(r=>r.nivel==="pronto"),sf=rl.filter(r=>r.nivel==="sinFecha");
            if(!ur.length&&!pr.length&&!sf.length)return null;
            const need=ur.length+pr.length;
            return(
              <div style={{background:ur.length?"rgba(239,68,68,.07)":"rgba(245,158,11,.08)",border:"1px solid "+(ur.length?"rgba(239,68,68,.3)":"rgba(245,158,11,.3)"),borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
                <div style={{flex:1,minWidth:220}}>
                  🔄 {need>0?<><strong>{need} máquina(s) necesitan abastecimiento</strong>{ur.length>0&&<> · 🔴 {ur.length} urgente(s)</>}{pr.length>0&&<> · 🟠 {pr.length} pronto</>}</>:<strong>Registra la última recarga de {sf.length} máquina(s)</strong>}
                  <div style={{marginTop:4,fontSize:12,color:"var(--muted)"}}>
                    {[...ur,...pr].slice(0,6).map(r=>String(r.m.nombre).trim()+" ("+r.pct.toFixed(0)+"%)").join(" · ")}
                    {need>0&&sf.length>0&&<div>Además {sf.length} sin fecha de última recarga.</div>}
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={()=>setTab("abastecimiento")}>Ver máquinas</button>
                <button className="btn btn-secondary btn-sm" onClick={()=>setBannerAbastOculto(true)}>Ocultar</button>
              </div>);
          })()}
          {(esAdmin||esAlmacenero)&&idsOk.includes("ventasAtento")&&!bannerVentasOculto&&(()=>{
            const fl=ventasFaltantes(data);
            if(!fl.length)return null;
            return(
              <div style={{background:"rgba(59,130,246,.08)",border:"1px solid rgba(59,130,246,.3)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
                <div style={{flex:1,minWidth:220}}>
                  📡 <strong>Falta subir ventas de Atento</strong> en {fl.length} máquina(s):
                  <div style={{marginTop:4,fontSize:12,color:"var(--muted)",lineHeight:1.6}}>
                    {fl.slice(0,6).map(f=><div key={f.maq.id}><strong style={{color:"var(--text)"}}>{String(f.maq.nombre).trim()}</strong>{f.ultima?<> — falta desde el <strong>{_ddmm(f.desde)}</strong> hasta ayer ({f.dias} día{f.dias>1?"s":""})</>:<> — aún no se subió ningún reporte</>}</div>)}
                    {fl.length>6&&<div>y {fl.length-6} más…</div>}
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={()=>setTab("ventasAtento")}>Subir ventas</button>
                <button className="btn btn-secondary btn-sm" onClick={()=>setBannerVentasOculto(true)}>Ocultar</button>
              </div>);
          })()}
          <RC/>
        </div>
      </main>
    </div>
    {fotoPendiente&&(()=>{
      const mq=(data.maquinas||[]).find(x=>x.id===fotoPendiente);
      return(
        <div className="modal-overlay"><div className="modal" style={{maxWidth:420}}>
          <h3 style={{margin:"0 0 8px"}}>✅ Stock guardado</h3>
          <p style={{fontSize:14,margin:"0 0 14px"}}>Recargaste <strong>{mq?mq.nombre:"la máquina"}</strong>. ¿Quieres subir ahora la foto de la máquina abastecida?</p>
          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={()=>setFotoPendiente(null)}>Después</button>
            <button className="btn btn-primary" onClick={()=>{setMaqFotoPre(fotoPendiente);setFotoPendiente(null);setTab("planograma");}}>📸 Subir foto ahora</button>
          </div>
        </div></div>
      );
    })()}
    {syncing
      ?<div className="syncing"><Icon name="spin" size={12}/> Guardando...</div>
      :<button onClick={loadAll} title="Actualizar datos" style={{background:"none",border:"1px solid rgba(245,158,11,.25)",borderRadius:7,padding:"4px 10px",cursor:"pointer",fontSize:11,color:"#94a3b8",display:"flex",alignItems:"center",gap:4}}>⟳ Actualizar</button>
    }
    </>
  );
}
