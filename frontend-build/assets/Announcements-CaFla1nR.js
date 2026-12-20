import{a as s,j as e,L as j}from"./vendor-react-D-XsaAzS.js";import{a as U,u as I,b as v,A as N,s as $,U as z}from"./index-Cdml21iu.js";import{P as R}from"./plus-C4dm1TdY.js";import{S as q}from"./search-Dx_U6tNy.js";import{C as k}from"./calendar-iB_sQg6y.js";import{M as A}from"./megaphone-Cqwspg9Y.js";import{C}from"./check-circle-Cl0zbdu5.js";import{A as M}from"./alert-circle-ZKNaDdn9.js";import{I as S}from"./info-X5Wi-LjJ.js";const ee=()=>{const{user:d}=U(),[c,g]=s.useState([]),[D,P]=s.useState(!0),[m,x]=s.useState(""),[l,f]=s.useState(""),[o,b]=s.useState(""),[i,y]=s.useState("recent"),[X,u]=s.useState(!1),[r,n]=s.useState({title:"",content:"",type:"general",priority:"medium"}),{isDark:h}=I();s.useEffect(()=>{Y()},[l,o,i]);const Y=async()=>{try{const t=new URLSearchParams;l&&t.append("type",l),o&&t.append("priority",o),i&&t.append("sortBy",i);const a=localStorage.getItem("token"),p=await v.get(`${N}/announcements?${t}`,{headers:a?{Authorization:`Bearer ${a}`}:{}});g(p.data)}catch{$("Error fetching announcements")}finally{P(!1)}},L=async t=>{if(t.preventDefault(),!!d)try{const a=localStorage.getItem("token"),p=await v.post(`${N}/announcements`,{title:r.title,content:r.content,type:r.type,priority:r.priority},{headers:{Authorization:`Bearer ${a}`}});g([p.data,...c]),n({title:"",content:"",type:"general",priority:"medium"}),u(!1)}catch{$("Error creating announcement")}},_=t=>{switch(t){case"high":return e.jsx(M,{className:"h-4 w-4 text-red-500"});case"medium":return e.jsx(S,{className:"h-4 w-4 text-yellow-500"});case"low":return e.jsx(C,{className:"h-4 w-4 text-green-500"});default:return e.jsx(S,{className:"h-4 w-4 text-gray-500"})}},E=t=>{switch(t){case"high":return"bg-red-100 text-red-800 border-red-200";case"medium":return"bg-yellow-100 text-yellow-800 border-yellow-200";case"low":return"bg-green-100 text-green-800 border-green-200";default:return"bg-gray-100 text-gray-800 border-gray-200"}},T=t=>{switch(t){case"maintenance":return e.jsx(M,{className:"h-4 w-4"});case"feature":return e.jsx(C,{className:"h-4 w-4"});case"event":return e.jsx(k,{className:"h-4 w-4"});default:return e.jsx(A,{className:"h-4 w-4"})}},w=c.filter(t=>t.title.toLowerCase().includes(m.toLowerCase())||t.content.toLowerCase().includes(m.toLowerCase())),B=[...new Set(c.map(t=>t.type))],F=["high","medium","low"];return D?e.jsx("div",{className:"min-h-screen flex items-center justify-center",children:e.jsx("div",{className:"animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"})}):e.jsxs("div",{className:`min-h-screen transition-colors duration-300 relative ${h?"bg-gradient-to-br from-[#0A0A0A] via-[#141414] to-[#0A0A0A]":"bg-gradient-to-br from-[#f0f4ff] via-[#FEFCE8] to-[#f7faff]"}`,children:[h&&e.jsxs(e.Fragment,{children:[e.jsx("style",{children:`
            @keyframes galaxy-drift {
              0%, 100% {
                transform: translateX(0px) translateY(0px) rotate(0deg);
                opacity: 0.8;
              }
              25% {
                transform: translateX(30px) translateY(-20px) rotate(90deg);
                opacity: 1;
              }
              50% {
                transform: translateX(-15px) translateY(25px) rotate(180deg);
                opacity: 0.6;
              }
              75% {
                transform: translateX(40px) translateY(10px) rotate(270deg);
                opacity: 0.9;
              }
            }
            @keyframes stellar-twinkle {
              0%, 100% { opacity: 0.3; transform: scale(0.8) rotate(0deg); }
              25% { opacity: 0.8; transform: scale(1.2) rotate(90deg); }
              50% { opacity: 1; transform: scale(1) rotate(180deg); }
              75% { opacity: 0.5; transform: scale(1.1) rotate(270deg); }
            }
            @keyframes cosmic-float {
              0% { transform: translateY(100vh) translateX(0px) rotate(0deg); opacity: 0; }
              10% { opacity: 0.6; }
              90% { opacity: 0.6; }
              100% { transform: translateY(-100px) translateX(50px) rotate(360deg); opacity: 0; }
            }
            @keyframes nebula-pulse {
              0%, 100% { 
                transform: scale(1) rotate(0deg);
                opacity: 0.1;
              }
              50% { 
                transform: scale(1.1) rotate(180deg);
                opacity: 0.3;
              }
            }
            .galaxy-drift {
              animation: galaxy-drift 8s ease-in-out infinite;
            }
            .stellar-twinkle {
              animation: stellar-twinkle 3s ease-in-out infinite;
            }
            .cosmic-float {
              animation: cosmic-float 12s linear infinite;
            }
            .nebula-pulse {
              animation: nebula-pulse 15s ease-in-out infinite;
            }
          `}),e.jsxs("div",{className:"fixed inset-0 pointer-events-none overflow-hidden z-0",children:[e.jsx("div",{className:"absolute top-1/4 left-1/6 w-96 h-96 bg-gradient-to-br from-purple-900/20 to-blue-900/20 nebula-pulse rounded-full blur-3xl"}),e.jsx("div",{className:"absolute bottom-1/4 right-1/6 w-80 h-80 bg-gradient-to-br from-indigo-900/20 to-violet-900/20 nebula-pulse rounded-full blur-3xl",style:{animationDelay:"7s"}}),e.jsx("div",{className:"absolute top-1/2 left-1/2 w-64 h-64 bg-gradient-to-br from-cyan-900/15 to-teal-900/15 nebula-pulse rounded-full blur-2xl",style:{animationDelay:"3s"}}),Array.from({length:50}).map((t,a)=>e.jsx("div",{className:`stellar-twinkle absolute ${a%8===0?"w-1 h-1 bg-blue-300":a%8===1?"w-0.5 h-0.5 bg-purple-300":a%8===2?"w-1.5 h-1.5 bg-cyan-300":a%8===3?"w-0.5 h-0.5 bg-white":a%8===4?"w-1 h-1 bg-indigo-300":a%8===5?"w-0.5 h-0.5 bg-violet-300":a%8===6?"w-1 h-1 bg-teal-300":"w-0.5 h-0.5 bg-pink-300"} rounded-full`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDelay:`${Math.random()*3}s`,animationDuration:`${3+Math.random()*2}s`}},`galaxy-star-${a}`)),Array.from({length:12}).map((t,a)=>e.jsx("div",{className:`cosmic-float absolute w-2 h-2 ${a%4===0?"bg-gradient-to-r from-blue-400 to-cyan-400":a%4===1?"bg-gradient-to-r from-purple-400 to-pink-400":a%4===2?"bg-gradient-to-r from-indigo-400 to-blue-400":"bg-gradient-to-r from-violet-400 to-purple-400"} rounded-full blur-sm`,style:{left:`${Math.random()*100}%`,animationDelay:`${Math.random()*12}s`,animationDuration:`${12+Math.random()*8}s`}},`cosmic-star-${a}`)),Array.from({length:15}).map((t,a)=>e.jsx("div",{className:`galaxy-drift absolute ${a%5===0?"w-3 h-3 bg-blue-500/30":a%5===1?"w-2 h-2 bg-purple-500/30":a%5===2?"w-2.5 h-2.5 bg-cyan-500/30":a%5===3?"w-2 h-2 bg-indigo-500/30":"w-3 h-3 bg-violet-500/30"} rounded-full blur-sm`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDuration:`${8+Math.random()*4}s`,animationDelay:`${Math.random()*8}s`}},`galaxy-particle-${a}`))]})]}),!h&&e.jsxs(e.Fragment,{children:[e.jsx("style",{children:`
            @keyframes light-constellation {
              0%, 100% {
                transform: translateY(0px) translateX(0px) rotate(0deg);
                opacity: 0.4;
              }
              25% {
                transform: translateY(-10px) translateX(15px) rotate(90deg);
                opacity: 0.7;
              }
              50% {
                transform: translateY(5px) translateX(-8px) rotate(180deg);
                opacity: 0.9;
              }
              75% {
                transform: translateY(-20px) translateX(20px) rotate(270deg);
                opacity: 0.5;
              }
            }
            @keyframes light-sparkle-dance {
              0%, 100% { opacity: 0.2; transform: scale(0.8) rotate(0deg); }
              50% { opacity: 0.8; transform: scale(1.3) rotate(180deg); }
            }
            @keyframes light-stardust {
              0% { transform: translateY(100px) translateX(0px) rotate(0deg); opacity: 0; }
              10% { opacity: 0.5; }
              90% { opacity: 0.5; }
              100% { transform: translateY(-100px) translateX(40px) rotate(360deg); opacity: 0; }
            }
            @keyframes aurora-glow {
              0%, 100% { 
                background: linear-gradient(45deg, rgba(59, 130, 246, 0.1), rgba(147, 51, 234, 0.1));
                transform: scale(1) rotate(0deg);
              }
              33% { 
                background: linear-gradient(45deg, rgba(236, 72, 153, 0.1), rgba(59, 130, 246, 0.1));
                transform: scale(1.1) rotate(120deg);
              }
              66% { 
                background: linear-gradient(45deg, rgba(34, 197, 94, 0.1), rgba(236, 72, 153, 0.1));
                transform: scale(0.9) rotate(240deg);
              }
            }
            .light-constellation {
              animation: light-constellation 7s ease-in-out infinite;
            }
            .light-sparkle-dance {
              animation: light-sparkle-dance 2.8s ease-in-out infinite;
            }
            .light-stardust {
              animation: light-stardust 9s linear infinite;
            }
            .aurora-glow {
              animation: aurora-glow 12s ease-in-out infinite;
            }
          `}),e.jsxs("div",{className:"fixed inset-0 pointer-events-none overflow-hidden z-0",children:[e.jsx("div",{className:"absolute top-1/5 left-1/4 w-80 h-80 aurora-glow rounded-full blur-3xl opacity-40"}),e.jsx("div",{className:"absolute bottom-1/4 right-1/3 w-96 h-96 aurora-glow rounded-full blur-3xl opacity-30",style:{animationDelay:"4s"}}),e.jsx("div",{className:"absolute top-2/3 left-1/6 w-64 h-64 aurora-glow rounded-full blur-2xl opacity-35",style:{animationDelay:"8s"}}),Array.from({length:35}).map((t,a)=>e.jsx("div",{className:`light-sparkle-dance absolute ${a%7===0?"w-1.5 h-1.5 bg-blue-400/60":a%7===1?"w-1 h-1 bg-purple-400/60":a%7===2?"w-1.5 h-1.5 bg-pink-400/60":a%7===3?"w-1 h-1 bg-indigo-400/60":a%7===4?"w-1.5 h-1.5 bg-cyan-400/60":a%7===5?"w-1 h-1 bg-violet-400/60":"w-1.5 h-1.5 bg-teal-400/60"} rounded-full`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDelay:`${Math.random()*2.8}s`,animationDuration:`${2.8+Math.random()*1.5}s`}},`constellation-${a}`)),Array.from({length:20}).map((t,a)=>e.jsx("div",{className:`light-stardust absolute w-1 h-1 ${a%5===0?"bg-blue-300/50":a%5===1?"bg-purple-300/50":a%5===2?"bg-pink-300/50":a%5===3?"bg-cyan-300/50":"bg-indigo-300/50"} rounded-full`,style:{left:`${Math.random()*100}%`,animationDelay:`${Math.random()*9}s`,animationDuration:`${9+Math.random()*4}s`}},`stardust-${a}`)),Array.from({length:12}).map((t,a)=>e.jsx("div",{className:`light-constellation absolute ${a%4===0?"w-3 h-3 bg-gradient-to-br from-blue-200/40 to-purple-200/40":a%4===1?"w-2.5 h-2.5 bg-gradient-to-br from-pink-200/40 to-cyan-200/40":a%4===2?"w-3 h-3 bg-gradient-to-br from-indigo-200/40 to-violet-200/40":"w-2.5 h-2.5 bg-gradient-to-br from-teal-200/40 to-blue-200/40"} rounded-full blur-sm`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDuration:`${7+Math.random()*3}s`,animationDelay:`${Math.random()*7}s`}},`light-float-${a}`))]})]}),e.jsx("div",{className:"relative z-10",children:e.jsxs("div",{className:"max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8",children:[e.jsxs("div",{className:"flex items-center justify-between mb-6",children:[e.jsxs("div",{children:[e.jsx("h1",{className:"text-3xl font-bold text-gray-900 mb-1",children:"Announcements"}),e.jsx("p",{className:"text-gray-600",children:"Stay updated with the latest news and updates"})]}),d&&d.role==="admin"&&e.jsxs("button",{onClick:()=>u(!0),sound:"overlay.open",className:"flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700",children:[e.jsx(R,{className:"h-4 w-4 mr-2"}),"New Announcement"]})]}),X&&e.jsxs("div",{className:"bg-white rounded-lg shadow-sm p-6 mb-6",children:[e.jsx("h3",{className:"text-lg font-semibold mb-4",children:"Create New Announcement"}),e.jsxs("form",{onSubmit:L,children:[e.jsx("input",{type:"text",required:!0,placeholder:"Title",className:"w-full mb-3 px-3 py-2 border rounded-md",value:r.title,onChange:t=>n({...r,title:t.target.value})}),e.jsx("textarea",{rows:5,required:!0,placeholder:"Content",className:"w-full mb-3 px-3 py-2 border rounded-md",value:r.content,onChange:t=>n({...r,content:t.target.value})}),e.jsxs("div",{className:"grid grid-cols-2 gap-3 mb-3",children:[e.jsxs("select",{value:r.type,onChange:t=>n({...r,type:t.target.value}),className:"px-3 py-2 border rounded-md",children:[e.jsx("option",{value:"general",children:"General"}),e.jsx("option",{value:"maintenance",children:"Maintenance"}),e.jsx("option",{value:"feature",children:"Feature"}),e.jsx("option",{value:"event",children:"Event"})]}),e.jsxs("select",{value:r.priority,onChange:t=>n({...r,priority:t.target.value}),className:"px-3 py-2 border rounded-md",children:[e.jsx("option",{value:"low",children:"Low Priority"}),e.jsx("option",{value:"medium",children:"Medium Priority"}),e.jsx("option",{value:"high",children:"High Priority"})]})]}),e.jsxs("div",{className:"flex space-x-3",children:[e.jsx("button",{type:"submit",sound:"interaction.confirm",className:"px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700",children:"Publish"}),e.jsx("button",{type:"button",onClick:()=>u(!1),sound:"overlay.close",className:"px-4 py-2 border rounded-md",children:"Cancel"})]})]})]}),e.jsxs("div",{className:"bg-white rounded-lg shadow-sm p-6 mb-6 grid grid-cols-1 md:grid-cols-5 gap-4",children:[e.jsxs("div",{className:"relative",children:[e.jsx(q,{className:"absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400"}),e.jsx("input",{type:"text",placeholder:"Search announcements...",className:"w-full pl-10 pr-4 py-2 border rounded-md",value:m,onChange:t=>x(t.target.value)})]}),e.jsxs("select",{value:l,onChange:t=>f(t.target.value),className:"px-4 py-2 border rounded-md",children:[e.jsx("option",{value:"",children:"All Types"}),B.map(t=>e.jsx("option",{value:t,children:t.charAt(0).toUpperCase()+t.slice(1)},t))]}),e.jsxs("select",{value:o,onChange:t=>b(t.target.value),className:"px-4 py-2 border rounded-md",children:[e.jsx("option",{value:"",children:"All Priorities"}),F.map(t=>e.jsx("option",{value:t,children:t.charAt(0).toUpperCase()+t.slice(1)},t))]}),e.jsxs("select",{value:i,onChange:t=>y(t.target.value),className:"px-4 py-2 border rounded-md",children:[e.jsx("option",{value:"recent",children:"Most Recent"}),e.jsx("option",{value:"priority",children:"By Priority"})]}),e.jsx("button",{onClick:()=>{f(""),b(""),x(""),y("recent")},className:"px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700",children:"Clear Filters"})]}),e.jsx("div",{className:"space-y-4",children:w.map(t=>{var a;return e.jsx("div",{className:"bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow",children:e.jsx("div",{className:"flex justify-between items-start",children:e.jsxs("div",{className:"flex-1",children:[e.jsxs("div",{className:"flex items-center mb-3",children:[e.jsxs("div",{className:"flex items-center mr-3",children:[T(t.type),e.jsx("span",{className:"ml-1 text-sm font-medium text-gray-600 capitalize",children:t.type})]}),e.jsxs("div",{className:"flex items-center",children:[_(t.priority),e.jsx("span",{className:`ml-1 px-2 py-1 rounded-full text-xs font-medium border ${E(t.priority)}`,children:t.priority.toUpperCase()})]})]}),e.jsx(j,{to:`/announcements/${t._id}`,className:"text-xl font-semibold text-gray-900 hover:text-blue-600 transition-colors",children:t.title}),e.jsx("p",{className:"text-gray-700 mt-2 line-clamp-2",children:t.content.length>150?`${t.content.substring(0,150)}...`:t.content}),e.jsxs("div",{className:"flex items-center justify-between mt-4 text-sm text-gray-500",children:[e.jsxs("div",{className:"flex items-center space-x-4",children:[e.jsxs("div",{className:"flex items-center",children:[e.jsx(z,{className:"h-4 w-4 mr-1"}),e.jsxs("span",{children:["By ",((a=t.createdBy)==null?void 0:a.username)||"Unknown"]})]}),e.jsxs("div",{className:"flex items-center",children:[e.jsx(k,{className:"h-4 w-4 mr-1"}),e.jsx("span",{children:new Date(t.createdAt).toLocaleDateString()})]})]}),e.jsx(j,{to:`/announcements/${t._id}`,className:"text-blue-600 hover:text-blue-700 font-medium",children:"Read more →"})]})]})})},t._id)})}),w.length===0&&e.jsxs("div",{className:"text-center py-12 text-gray-600",children:[e.jsx(A,{className:"mx-auto h-12 w-12 mb-4 text-gray-400"}),e.jsx("p",{className:"text-lg font-medium mb-2",children:"No announcements found"}),e.jsx("p",{children:"Check back later for updates and news."})]})]})})]})};export{ee as default};
