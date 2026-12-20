import{a as s,j as e,L as U}from"./vendor-react-D-XsaAzS.js";import{a as P,u as z,b as p,A,s as w}from"./index-Cdml21iu.js";import{P as q}from"./plus-C4dm1TdY.js";import{S as R}from"./search-Dx_U6tNy.js";import{P as V,T as G}from"./thumbs-down-JmRfui8q.js";import{L as H}from"./lock-Z_QyZv6o.js";import{M as B}from"./message-square-LszzsT7I.js";import{T as I}from"./thumbs-up-C0oOyq_-.js";const ae=()=>{const{user:o,token:d}=P(),{isDark:r}=z(),[b,y]=s.useState([]),[D,M]=s.useState(!0),[h,v]=s.useState(null),[x,j]=s.useState(""),[i,C]=s.useState(""),[f,F]=s.useState(""),[S,L]=s.useState([]),[c,$]=s.useState("recent"),[T,u]=s.useState(!1),[l,m]=s.useState({title:"",content:"",tags:""});s.useEffect(()=>{N()},[i,c]);const N=async()=>{try{const t=new URLSearchParams;i&&t.append("tag",i),c&&t.append("sortBy",c);const a=await p.get(`${A}/discussion?${t}`);y(a.data.discussions);const n=Array.from(new Set(a.data.discussions.map(Y=>Y.author.username)));L(n)}catch{w("Error fetching discussions")}finally{M(!1)}},_=async t=>{if(t.preventDefault(),!(!o||!d))try{const a=await p.post(`${A}/discussion`,{title:l.title,content:l.content,tags:l.tags.split(",").map(n=>n.trim()).filter(n=>n)},{headers:{Authorization:`Bearer ${d}`,"Content-Type":"application/json"}});y([a.data,...b]),m({title:"",content:"",tags:""}),u(!1)}catch{w("Error creating discussion")}},E=async(t,a)=>{if(!(!o||!d)){v(t);try{await p.post(`${A}/discussion/${t}/vote`,{type:a},{headers:{Authorization:`Bearer ${d}`,"Content-Type":"application/json"}}),await N()}catch{w("Error voting")}finally{v(null)}}},k=b.filter(t=>(t.title.toLowerCase().includes(x.toLowerCase())||t.content.toLowerCase().includes(x.toLowerCase()))&&(f?t.author.username===f:!0)),g=(t,a)=>t.some(n=>n.toString()===a),X=[...new Set(b.flatMap(t=>t.tags))];return D?e.jsx("div",{className:"min-h-screen flex items-center justify-center",children:e.jsx("div",{className:"animate-spin rounded-full h-16 w-16 border-b-2 border-gold-500"})}):e.jsxs("div",{className:`min-h-screen transition-colors duration-300 relative ${r?"bg-gradient-to-br from-[#0A0A0A] via-[#141414] to-[#0A0A0A]":"bg-gradient-to-br from-[#f0f4ff] via-[#FEFCE8] to-[#f7faff]"}`,children:[r&&e.jsxs(e.Fragment,{children:[e.jsx("style",{children:`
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
          `}),e.jsxs("div",{className:"fixed inset-0 pointer-events-none overflow-hidden z-0",children:[e.jsx("div",{className:"absolute top-1/4 left-1/6 w-96 h-96 bg-gradient-to-br from-gold-400/20 to-gold-500/20 nebula-pulse rounded-full blur-3xl"}),e.jsx("div",{className:"absolute bottom-1/4 right-1/6 w-80 h-80 bg-gradient-to-br from-gold-400/20 to-gold-500/20 nebula-pulse rounded-full blur-3xl",style:{animationDelay:"7s"}}),e.jsx("div",{className:"absolute top-1/2 left-1/2 w-64 h-64 bg-gradient-to-br from-gold-900/15 to-gold-900/15 nebula-pulse rounded-full blur-2xl",style:{animationDelay:"3s"}}),Array.from({length:50}).map((t,a)=>e.jsx("div",{className:`stellar-twinkle absolute ${a%8===0?"w-1 h-1 bg-gold-300":a%8===1?"w-0.5 h-0.5 bg-gold-300":a%8===2?"w-1.5 h-1.5 bg-gold-300":a%8===3?"w-0.5 h-0.5 bg-white":a%8===4?"w-1 h-1 bg-gold-300":a%8===5?"w-0.5 h-0.5 bg-gold-300":a%8===6?"w-1 h-1 bg-gold-300":"w-0.5 h-0.5 bg-gold-300"} rounded-full`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDelay:`${Math.random()*3}s`,animationDuration:`${3+Math.random()*2}s`}},`galaxy-star-${a}`)),Array.from({length:12}).map((t,a)=>e.jsx("div",{className:`cosmic-float absolute w-2 h-2 ${a%4===0||a%4===1?"bg-gradient-to-r from-gold-400 to-gold-400":(a%4===2,"bg-gradient-to-r from-gold-400 to-gold-500")} rounded-full blur-sm`,style:{left:`${Math.random()*100}%`,animationDelay:`${Math.random()*12}s`,animationDuration:`${12+Math.random()*8}s`}},`cosmic-star-${a}`)),Array.from({length:15}).map((t,a)=>e.jsx("div",{className:`galaxy-drift absolute ${a%5===0?"w-3 h-3 bg-gold-500/30":a%5===1?"w-2 h-2 bg-gold-500/30":a%5===2?"w-2.5 h-2.5 bg-gold-500/30":a%5===3?"w-2 h-2 bg-gold-500/30":"w-3 h-3 bg-gold-500/30"} rounded-full blur-sm`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDuration:`${8+Math.random()*4}s`,animationDelay:`${Math.random()*8}s`}},`galaxy-particle-${a}`))]})]}),!r&&e.jsxs(e.Fragment,{children:[e.jsx("style",{children:`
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
          `}),e.jsxs("div",{className:"fixed inset-0 pointer-events-none overflow-hidden z-0",children:[e.jsx("div",{className:"absolute top-1/5 left-1/4 w-80 h-80 aurora-glow rounded-full blur-3xl opacity-40"}),e.jsx("div",{className:"absolute bottom-1/4 right-1/3 w-96 h-96 aurora-glow rounded-full blur-3xl opacity-30",style:{animationDelay:"4s"}}),e.jsx("div",{className:"absolute top-2/3 left-1/6 w-64 h-64 aurora-glow rounded-full blur-2xl opacity-35",style:{animationDelay:"8s"}}),Array.from({length:35}).map((t,a)=>e.jsx("div",{className:`light-sparkle-dance absolute ${a%7===0?"w-1.5 h-1.5 bg-gold-400/60":a%7===1?"w-1 h-1 bg-gold-400/60":a%7===2?"w-1.5 h-1.5 bg-gold-400/60":a%7===3?"w-1 h-1 bg-gold-400/60":a%7===4?"w-1.5 h-1.5 bg-gold-400/60":a%7===5?"w-1 h-1 bg-gold-400/60":"w-1.5 h-1.5 bg-gold-400/60"} rounded-full`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDelay:`${Math.random()*2.8}s`,animationDuration:`${2.8+Math.random()*1.5}s`}},`constellation-${a}`)),Array.from({length:20}).map((t,a)=>e.jsx("div",{className:`light-stardust absolute w-1 h-1 ${a%5===0||a%5===1||a%5===2||a%5===3,"bg-gold-300/50"} rounded-full`,style:{left:`${Math.random()*100}%`,animationDelay:`${Math.random()*9}s`,animationDuration:`${9+Math.random()*4}s`}},`stardust-${a}`)),Array.from({length:12}).map((t,a)=>e.jsx("div",{className:`light-constellation absolute ${a%4===0?"w-3 h-3 bg-gradient-to-br from-gold-400/40 to-gold-500/40":a%4===1?"w-2.5 h-2.5 bg-gradient-to-br from-gold-200/40 to-gold-200/40":a%4===2?"w-3 h-3 bg-gradient-to-br from-gold-400/40 to-gold-500/40":"w-2.5 h-2.5 bg-gradient-to-br from-gold-200/40 to-gold-500/40"} rounded-full blur-sm`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDuration:`${7+Math.random()*3}s`,animationDelay:`${Math.random()*7}s`}},`light-float-${a}`))]})]}),e.jsx("div",{className:"relative z-10",children:e.jsxs("div",{className:"max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8",children:[e.jsxs("div",{className:"flex items-center justify-between mb-6",children:[e.jsxs("div",{children:[e.jsx("h1",{className:`text-3xl font-bold mb-1 ${r?"text-[#FAFAF9] drop-shadow-lg":"text-[#171717]"}`,children:"Discussion Forum"}),e.jsx("p",{className:`${r?"text-[#A8A29E]":"text-[#64748b]"}`,children:"Ask questions, share knowledge, and connect with the community"})]}),o&&e.jsxs("button",{onClick:()=>u(!0),sound:"overlay.open",className:`flex items-center px-4 py-2 rounded-md font-semibold shadow-md transition-all duration-200 ${r?"bg-gradient-to-r from-[#EAB308] to-[#CA8A04] text-black hover:from-[#CA8A04] hover:to-[#EAB308]":"bg-gradient-to-r from-[#FACC15] to-[#EAB308] text-black hover:from-[#EAB308] hover:to-[#FACC15]"}`,children:[e.jsx(q,{className:"h-4 w-4 mr-2"}),"New Discussion"]})]}),T&&e.jsxs("div",{className:`rounded-lg shadow-lg p-6 mb-6 ${r?"bg-gradient-to-br from-[#141414] to-[#0A0A0A] border border-[#EAB308]/30":"bg-gradient-to-br from-[#FEFCE8] to-[#f7faff] border border-[#FACC15]/20"}`,children:[e.jsx("h3",{className:`text-lg font-semibold mb-4 ${r?"text-[#FAFAF9]":"text-[#171717]"}`,children:"Create New Discussion"}),e.jsxs("form",{onSubmit:_,children:[e.jsx("input",{type:"text",required:!0,placeholder:"Title",className:`w-full mb-3 px-3 py-2 rounded-md border ${r?"bg-[#141414] text-[#FAFAF9] border-[#EAB308]/30 placeholder-[#A8A29E]":"bg-white text-[#171717] border-[#FACC15]/20 placeholder-[#64748b]"}`,value:l.title,onChange:t=>m({...l,title:t.target.value})}),e.jsx("textarea",{rows:5,required:!0,placeholder:"Content",className:`w-full mb-3 px-3 py-2 rounded-md border ${r?"bg-[#141414] text-[#FAFAF9] border-[#EAB308]/30 placeholder-[#A8A29E]":"bg-white text-[#171717] border-[#FACC15]/20 placeholder-[#64748b]"}`,value:l.content,onChange:t=>m({...l,content:t.target.value})}),e.jsx("input",{type:"text",placeholder:"Tags (comma separated)",className:`w-full mb-3 px-3 py-2 rounded-md border ${r?"bg-[#141414] text-[#FAFAF9] border-[#EAB308]/30 placeholder-[#A8A29E]":"bg-white text-[#171717] border-[#FACC15]/20 placeholder-[#64748b]"}`,value:l.tags,onChange:t=>m({...l,tags:t.target.value})}),e.jsxs("div",{className:"flex space-x-3",children:[e.jsx("button",{type:"submit",sound:"interaction.confirm",className:`px-4 py-2 rounded-md font-semibold shadow transition-all duration-200 ${r?"bg-gradient-to-r from-[#EAB308] to-[#CA8A04] text-black hover:from-[#CA8A04] hover:to-[#EAB308]":"bg-gradient-to-r from-[#FACC15] to-[#EAB308] text-black hover:from-[#EAB308] hover:to-[#FACC15]"}`,children:"Submit"}),e.jsx("button",{type:"button",onClick:()=>u(!1),sound:"overlay.close",className:`px-4 py-2 rounded-md border font-semibold ${r?"border-[#EAB308]/30 text-[#A8A29E] bg-[#141414] hover:bg-[#0A0A0A]":"border-[#FACC15]/20 text-[#64748b] bg-white hover:bg-[#FEFCE8]"}`,children:"Cancel"})]})]})]}),e.jsxs("div",{className:`rounded-lg shadow-md p-6 mb-6 grid grid-cols-1 md:grid-cols-5 gap-4 ${r?"bg-gradient-to-br from-[#141414] to-[#0A0A0A] border border-[#EAB308]/20":"bg-gradient-to-br from-[#FEFCE8] to-[#f7faff] border border-[#FACC15]/10"}`,children:[e.jsxs("div",{className:"relative",children:[e.jsx(R,{className:`absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${r?"text-[#A8A29E]":"text-[#FACC15]"}`}),e.jsx("input",{type:"text",placeholder:"Search discussions...",className:`w-full pl-10 pr-4 py-2 rounded-md border ${r?"bg-[#141414] text-[#FAFAF9] border-[#EAB308]/20 placeholder-[#A8A29E]":"bg-white text-[#171717] border-[#FACC15]/10 placeholder-[#64748b]"}`,value:x,onChange:t=>j(t.target.value)})]}),e.jsxs("select",{value:i,onChange:t=>C(t.target.value),className:`px-4 py-2 rounded-md border ${r?"bg-[#141414] text-[#FAFAF9] border-[#EAB308]/20":"bg-white text-[#171717] border-[#FACC15]/10"}`,children:[e.jsx("option",{value:"",children:"All Tags"}),X.map(t=>e.jsx("option",{value:t,children:t},t))]}),e.jsxs("select",{value:c,onChange:t=>$(t.target.value),className:`px-4 py-2 rounded-md border ${r?"bg-[#141414] text-[#FAFAF9] border-[#EAB308]/20":"bg-white text-[#171717] border-[#FACC15]/10"}`,children:[e.jsx("option",{value:"recent",children:"Most Recent"}),e.jsx("option",{value:"popular",children:"Most Popular"})]}),e.jsxs("select",{value:f,onChange:t=>F(t.target.value),className:`px-4 py-2 rounded-md border ${r?"bg-[#141414] text-[#FAFAF9] border-[#EAB308]/20":"bg-white text-[#171717] border-[#FACC15]/10"}`,children:[e.jsx("option",{value:"",children:"All Users"}),S.map(t=>e.jsx("option",{value:t,children:t},t))]}),e.jsx("button",{onClick:()=>{C(""),j(""),$("recent"),F("")},className:"px-4 py-2 rounded-md font-semibold shadow transition-all duration-200 bg-gradient-to-r from-[#ef4444] to-[#f87171] text-white hover:from-[#f87171] hover:to-[#ef4444]",children:"Clear Filters"})]}),e.jsx("div",{className:"space-y-4",children:k.map(t=>e.jsxs("div",{className:`p-6 rounded-lg shadow-lg transition-all duration-200 ${r?"bg-gradient-to-br from-[#141414] to-[#0A0A0A] border border-[#EAB308]/20":"bg-gradient-to-br from-[#FEFCE8] to-[#f7faff] border border-[#FACC15]/10"}`,children:[h===t._id&&e.jsx("div",{className:"absolute inset-0 flex items-center justify-center bg-black/20 dark:bg-black/40 z-10",children:e.jsx("div",{className:"animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500"})}),e.jsxs("div",{className:"flex justify-between items-start relative",children:[e.jsxs("div",{className:"flex-1",children:[e.jsxs("div",{className:"flex items-center mb-2",children:[t.isPinned&&e.jsx(V,{className:"h-4 w-4 text-[#EAB308] mr-1"}),t.isLocked&&e.jsx(H,{className:"h-4 w-4 text-[#ef4444] mr-1"}),e.jsx(U,{to:`/top/${t._id}`,className:`text-lg font-semibold hover:underline ${r?"text-[#FAFAF9] hover:text-[#FACC15]":"text-[#171717] hover:text-[#EAB308]"}`,children:t.title})]}),e.jsx("p",{className:`mb-3 line-clamp-3 ${r?"text-[#A8A29E]":"text-[#64748b]"}`,children:t.content}),e.jsx("div",{className:"flex flex-wrap gap-2 mb-3",children:t.tags.map(a=>e.jsx("span",{className:`text-xs px-2 py-1 rounded-full font-semibold shadow ${r?"bg-gradient-to-r from-[#EAB308]/30 to-[#FACC15]/30 text-[#FAFAF9]":"bg-gradient-to-r from-[#FACC15]/20 to-[#EAB308]/20 text-[#171717]"}`,children:a},a))}),e.jsxs("div",{className:`flex justify-between text-sm ${r?"text-[#A8A29E]":"text-[#64748b]"}`,children:[e.jsxs("div",{className:"flex space-x-3",children:[e.jsxs("span",{children:["By ",t.author.username]}),e.jsx("span",{children:new Date(t.createdAt).toLocaleDateString()})]}),e.jsxs("div",{className:"flex items-center space-x-1",children:[e.jsx(B,{className:`h-4 w-4 ${r?"text-[#FACC15]":"text-[#A16207]"}`}),e.jsx("span",{children:t.comments.length})]})]})]}),e.jsxs("div",{className:"ml-4 flex flex-col items-center space-y-1",children:[e.jsx("button",{onClick:()=>E(t._id,"up"),disabled:!o||h===t._id,className:`p-1 rounded-full transition-all duration-200 shadow ${o?o&&g(t.upvotes,o.id)?"bg-gradient-to-r from-[#22c55e] to-[#FACC15] hover:from-[#FACC15] hover:to-[#22c55e] shadow-lg transform hover:scale-110":r?"bg-[#141414] border border-[#22c55e]/30 hover:bg-[#0A0A0A]":"bg-gray-50 border border-[#22c55e]/20 hover:bg-[#FEFCE8]":r?"bg-[#141414] border border-[#EAB308]/10 cursor-not-allowed":"bg-gray-50 border border-[#FACC15]/10 cursor-not-allowed"}`,children:e.jsx(I,{className:`h-4 w-4 ${o&&g(t.upvotes,o.id)?"text-white":"text-[#22c55e]"}`})}),e.jsx("span",{className:`text-sm font-medium px-2 py-1 rounded-md min-w-[32px] text-center shadow ${r?"bg-[#141414] text-[#FAFAF9] border border-[#EAB308]/20":"bg-[#FEFCE8] text-[#171717] border border-[#FACC15]/10"}`,children:t.upvotes.length-t.downvotes.length}),e.jsx("button",{onClick:()=>E(t._id,"down"),disabled:!o||h===t._id,className:`p-1 rounded-full transition-all duration-200 shadow ${o?o&&g(t.downvotes,o.id)?"bg-gradient-to-r from-[#ef4444] to-[#f87171] hover:from-[#f87171] hover:to-[#ef4444] shadow-lg transform hover:scale-110":r?"bg-[#141414] border border-[#ef4444]/30 hover:bg-[#0A0A0A]":"bg-gray-50 border border-[#ef4444]/20 hover:bg-[#FEFCE8]":r?"bg-[#141414] border border-[#EAB308]/10 cursor-not-allowed":"bg-gray-50 border border-[#FACC15]/10 cursor-not-allowed"}`,children:e.jsx(G,{className:`h-4 w-4 ${o&&g(t.downvotes,o.id)?"text-white":"text-[#ef4444]"}`})})]})]})]},t._id))}),k.length===0&&e.jsxs("div",{className:`text-center py-12 ${r?"text-[#A8A29E]":"text-[#64748b]"}`,children:[e.jsx(B,{className:`mx-auto h-10 w-10 mb-2 ${r?"text-[#FACC15]":"text-[#A16207]"}`}),e.jsx("p",{children:"No discussions found."})]})]})})]})};export{ae as default};
