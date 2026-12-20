import{u as z,a as l,j as e}from"./vendor-react-D-XsaAzS.js";import{c as b,a as U,u as T,b as C,A as F,g as x,U as E}from"./index-Cdml21iu.js";import{S as H}from"./star-EQY4gT7b.js";import{P as G,M as L}from"./phone-BeuHL8MO.js";import{C as K}from"./check-circle-Cl0zbdu5.js";/**
 * @license lucide-react v0.344.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h=b("Gift",[["rect",{x:"3",y:"8",width:"18",height:"4",rx:"1",key:"bkv52"}],["path",{d:"M12 8v13",key:"1c76mn"}],["path",{d:"M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7",key:"6wjy6b"}],["path",{d:"M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5",key:"1ihvrl"}]]);/**
 * @license lucide-react v0.344.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Q=b("ShoppingCart",[["circle",{cx:"8",cy:"21",r:"1",key:"jimo8o"}],["circle",{cx:"19",cy:"21",r:"1",key:"13723u"}],["path",{d:"M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12",key:"9zh506"}]]);/**
 * @license lucide-react v0.344.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const J=b("Truck",[["path",{d:"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2",key:"wrbu53"}],["path",{d:"M15 18H9",key:"1lyqi6"}],["path",{d:"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14",key:"lysw3i"}],["circle",{cx:"17",cy:"18",r:"2",key:"332jqn"}],["circle",{cx:"7",cy:"18",r:"2",key:"19iecd"}]]),ae=()=>{const{user:r,token:d,updateCoins:M}=U(),{isDark:m}=T(),y=z(),[S,p]=l.useState([]),[A,D]=l.useState(!0),[o,f]=l.useState(null),[Y,g]=l.useState(!1),[c,k]=l.useState(1),[w,j]=l.useState(!1),[u,X]=l.useState("all"),[s,n]=l.useState({fullName:"",phone:"",address:"",city:"",state:"",pincode:""}),_=["all","electronics","clothing","books","accessories","vouchers"];l.useEffect(()=>{if(!r||!d){y("/login");return}R()},[r,d,y]);const R=async()=>{try{const a=await C.get(`${F}/redeem/items`,{headers:{Authorization:`Bearer ${d}`,"Content-Type":"application/json"}});p(a.data.items||[])}catch(a){console.error("Error fetching redeem items:",a),p([{_id:"1",name:"Coding T-Shirt",description:"Premium quality cotton t-shirt with coding quotes",coinsCost:500,category:"clothing",imageUrl:"https://via.placeholder.com/300x300/3B82F6/FFFFFF?text=Coding+T-Shirt",inStock:!0,popularity:95},{_id:"2",name:"Programming Mug",description:"Coffee mug for programmers with funny coding jokes",coinsCost:250,category:"accessories",imageUrl:"https://via.placeholder.com/300x300/10B981/FFFFFF?text=Programming+Mug",inStock:!0,popularity:88},{_id:"3",name:"Bluetooth Headphones",description:"Wireless headphones perfect for coding sessions",coinsCost:1200,category:"electronics",imageUrl:"https://via.placeholder.com/300x300/8B5CF6/FFFFFF?text=Headphones",inStock:!0,popularity:92},{_id:"4",name:"Algorithm Book",description:"Advanced algorithms and data structures book",coinsCost:800,category:"books",imageUrl:"https://via.placeholder.com/300x300/F59E0B/FFFFFF?text=Algorithm+Book",inStock:!0,popularity:85},{_id:"5",name:"Amazon Gift Card",description:"$25 Amazon gift card for your shopping needs",coinsCost:2e3,category:"vouchers",imageUrl:"https://via.placeholder.com/300x300/EF4444/FFFFFF?text=Gift+Card",inStock:!0,popularity:98},{_id:"6",name:"Mechanical Keyboard",description:"RGB mechanical keyboard for better coding experience",coinsCost:1500,category:"electronics",imageUrl:"https://via.placeholder.com/300x300/06B6D4/FFFFFF?text=Keyboard",inStock:!1,popularity:90}])}finally{D(!1)}},B=a=>{if(!a.inStock){alert("This item is currently out of stock!");return}const t=a.coinsCost*c;if(!r||(r.coins||0)<t){alert(`You need ${t} coins but only have ${(r==null?void 0:r.coins)||0} coins!`);return}f(a),g(!0)},q=async()=>{var N,$;if(!o||!r||!d)return;const a=["fullName","phone","address","city","state","pincode"];for(const i of a)if(!s[i]){alert(`Please fill in ${i.replace(/([A-Z])/g," $1").toLowerCase()}`);return}const t=o.coinsCost*c;if((r.coins||0)<t){alert(`Insufficient coins! You need ${t} but have ${r.coins||0}`);return}j(!0);try{const i={itemId:o._id,quantity:c,deliveryAddress:s};await C.post(`${F}/redeem/order`,i,{headers:{Authorization:`Bearer ${d}`,"Content-Type":"application/json"}});const P=(r.coins||0)-t;M(P),alert(`🎉 Redemption successful! ${t} coins deducted. Your order will be delivered to your address.`),g(!1),f(null),k(1),n({fullName:"",phone:"",address:"",city:"",state:"",pincode:""})}catch(i){console.error("Error processing redemption:",i),alert((($=(N=i.response)==null?void 0:N.data)==null?void 0:$.error)||"Failed to process redemption. Please try again.")}finally{j(!1)}},v=S.filter(a=>u==="all"||a.category===u),I=a=>({electronics:"bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",clothing:"bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",books:"bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",accessories:"bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",vouchers:"bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"})[a]||"bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";return A?e.jsx("div",{className:"min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900",children:e.jsxs("div",{className:"text-center",children:[e.jsx("div",{className:"animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent mx-auto mb-4"}),e.jsx("p",{className:"text-gray-600 dark:text-gray-400",children:"Loading redemption store..."})]})}):e.jsxs("div",{className:`min-h-screen transition-colors duration-300 relative ${m?"bg-gradient-to-br from-gray-900 via-slate-900 to-gray-900":"bg-gradient-to-br from-gray-50 via-white to-gray-100"}`,children:[m&&e.jsxs(e.Fragment,{children:[e.jsx("style",{children:`
            @keyframes ai-neural-pulse {
              0%, 100% {
                transform: translateX(0px) translateY(0px) scale(1) rotate(0deg);
                opacity: 0.6;
              }
              25% {
                transform: translateX(20px) translateY(-15px) scale(1.1) rotate(90deg);
                opacity: 1;
              }
              50% {
                transform: translateX(-10px) translateY(20px) scale(0.9) rotate(180deg);
                opacity: 0.8;
              }
              75% {
                transform: translateX(30px) translateY(5px) scale(1.05) rotate(270deg);
                opacity: 0.9;
              }
            }
            @keyframes ai-data-stream {
              0% { transform: translateY(-100px) translateX(0px) rotate(0deg); opacity: 0; }
              10% { opacity: 0.8; }
              90% { opacity: 0.8; }
              100% { transform: translateY(100vh) translateX(25px) rotate(360deg); opacity: 0; }
            }
            @keyframes neural-network {
              0%, 100% { 
                opacity: 0.4;
                transform: scale(1) rotate(0deg);
              }
              50% { 
                opacity: 1;
                transform: scale(1.1) rotate(180deg);
              }
            }
            @keyframes ai-constellation {
              0% { transform: rotate(0deg) translateX(120px) rotate(0deg); }
              100% { transform: rotate(360deg) translateX(120px) rotate(-360deg); }
            }
            @keyframes quantum-field {
              0%, 100% { 
                background: linear-gradient(45deg, rgba(59, 130, 246, 0.1), rgba(147, 51, 234, 0.1));
                transform: scale(1) rotate(0deg);
              }
              33% { 
                background: linear-gradient(45deg, rgba(16, 185, 129, 0.1), rgba(59, 130, 246, 0.1));
                transform: scale(1.1) rotate(120deg);
              }
              66% { 
                background: linear-gradient(45deg, rgba(139, 92, 246, 0.1), rgba(16, 185, 129, 0.1));
                transform: scale(0.9) rotate(240deg);
              }
            }
            @keyframes ai-circuit-flow {
              0% { transform: translateX(-100px) translateY(0px) rotate(0deg); opacity: 0; }
              10% { opacity: 0.7; }
              90% { opacity: 0.7; }
              100% { transform: translateX(100vw) translateY(20px) rotate(360deg); opacity: 0; }
            }
            .ai-neural-pulse {
              animation: ai-neural-pulse 7s ease-in-out infinite;
            }
            .ai-data-stream {
              animation: ai-data-stream 9s linear infinite;
            }
            .neural-network {
              animation: neural-network 3s ease-in-out infinite;
            }
            .ai-constellation {
              animation: ai-constellation 25s linear infinite;
            }
            .quantum-field {
              animation: quantum-field 14s ease-in-out infinite;
            }
            .ai-circuit-flow {
              animation: ai-circuit-flow 10s linear infinite;
            }
          `}),e.jsxs("div",{className:"fixed inset-0 pointer-events-none overflow-hidden z-0",children:[e.jsx("div",{className:"absolute top-1/4 left-1/5 w-96 h-96 quantum-field rounded-full blur-3xl"}),e.jsx("div",{className:"absolute bottom-1/3 right-1/4 w-80 h-80 quantum-field rounded-full blur-3xl",style:{animationDelay:"5s"}}),e.jsx("div",{className:"absolute top-2/3 left-1/3 w-64 h-64 quantum-field rounded-full blur-2xl",style:{animationDelay:"10s"}}),Array.from({length:35}).map((a,t)=>e.jsx("div",{className:`neural-network absolute ${t%7===0?"w-2 h-2 bg-blue-400 rounded-full":t%7===1?"w-1.5 h-1.5 bg-purple-400 rounded-full":t%7===2?"w-2 h-2 bg-cyan-400 rounded-full":t%7===3?"w-1 h-1 bg-green-400 rounded-full":t%7===4?"w-1.5 h-1.5 bg-teal-400 rounded-full":t%7===5?"w-2 h-2 bg-indigo-400 rounded-full":"w-1.5 h-1.5 bg-violet-400 rounded-full"}`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDelay:`${Math.random()*3}s`,animationDuration:`${3+Math.random()*2}s`}},`neural-node-${t}`)),Array.from({length:12}).map((a,t)=>e.jsx("div",{className:`ai-data-stream absolute w-1 h-6 ${t%4===0?"bg-gradient-to-b from-blue-400 to-transparent":t%4===1?"bg-gradient-to-b from-purple-400 to-transparent":t%4===2?"bg-gradient-to-b from-cyan-400 to-transparent":"bg-gradient-to-b from-green-400 to-transparent"}`,style:{left:`${Math.random()*100}%`,animationDelay:`${Math.random()*9}s`,animationDuration:`${9+Math.random()*4}s`}},`data-stream-${t}`)),Array.from({length:8}).map((a,t)=>e.jsx("div",{className:`ai-circuit-flow absolute w-1 h-1 ${t%4===0?"bg-blue-400":t%4===1?"bg-purple-400":t%4===2?"bg-cyan-400":"bg-green-400"} rounded-full`,style:{top:`${Math.random()*100}%`,animationDelay:`${Math.random()*10}s`,animationDuration:`${10+Math.random()*5}s`}},`circuit-flow-${t}`)),e.jsx("div",{className:"absolute top-1/4 left-1/4 w-4 h-4",children:e.jsx("div",{className:"ai-constellation w-2 h-2 bg-blue-400 rounded-full neural-network"})}),e.jsx("div",{className:"absolute top-3/4 right-1/3 w-4 h-4",children:e.jsx("div",{className:"ai-constellation w-2 h-2 bg-purple-400 rounded-full neural-network",style:{animationDelay:"8s"}})}),e.jsx("div",{className:"absolute top-1/2 left-2/3 w-4 h-4",children:e.jsx("div",{className:"ai-constellation w-2 h-2 bg-cyan-400 rounded-full neural-network",style:{animationDelay:"12s"}})}),Array.from({length:10}).map((a,t)=>e.jsx("div",{className:`ai-neural-pulse absolute ${t%4===0?"w-4 h-4 bg-gradient-to-br from-blue-500/40 to-cyan-500/40":t%4===1?"w-3 h-3 bg-gradient-to-br from-purple-500/40 to-violet-500/40":t%4===2?"w-3.5 h-3.5 bg-gradient-to-br from-green-500/40 to-teal-500/40":"w-4 h-4 bg-gradient-to-br from-indigo-500/40 to-purple-500/40"} rounded-full blur-sm`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDuration:`${7+Math.random()*3}s`,animationDelay:`${Math.random()*7}s`}},`ai-pulse-${t}`))]})]}),!m&&e.jsxs(e.Fragment,{children:[e.jsx("style",{children:`
            @keyframes light-ai-float {
              0%, 100% {
                transform: translateY(0px) translateX(0px) rotate(0deg);
                opacity: 0.5;
              }
              25% {
                transform: translateY(-10px) translateX(12px) rotate(90deg);
                opacity: 0.8;
              }
              50% {
                transform: translateY(6px) translateX(-8px) rotate(180deg);
                opacity: 1;
              }
              75% {
                transform: translateY(-15px) translateX(18px) rotate(270deg);
                opacity: 0.6;
              }
            }
            @keyframes light-data-particle {
              0% { transform: translateY(-30px) translateX(0px) rotate(0deg); opacity: 0; }
              10% { opacity: 0.6; }
              90% { opacity: 0.6; }
              100% { transform: translateY(100vh) translateX(20px) rotate(360deg); opacity: 0; }
            }
            @keyframes ai-aurora {
              0%, 100% { 
                background: linear-gradient(45deg, rgba(59, 130, 246, 0.12), rgba(147, 51, 234, 0.12));
                transform: scale(1) rotate(0deg);
              }
              33% { 
                background: linear-gradient(45deg, rgba(16, 185, 129, 0.12), rgba(59, 130, 246, 0.12));
                transform: scale(1.05) rotate(120deg);
              }
              66% { 
                background: linear-gradient(45deg, rgba(139, 92, 246, 0.12), rgba(16, 185, 129, 0.12));
                transform: scale(0.95) rotate(240deg);
              }
            }
            @keyframes light-neural-glow {
              0%, 100% { 
                box-shadow: 0 0 10px rgba(59, 130, 246, 0.3), 0 0 20px rgba(147, 51, 234, 0.2);
                opacity: 0.5; 
              }
              50% { 
                box-shadow: 0 0 20px rgba(59, 130, 246, 0.5), 0 0 40px rgba(147, 51, 234, 0.4);
                opacity: 1; 
              }
            }
            .light-ai-float {
              animation: light-ai-float 6s ease-in-out infinite;
            }
            .light-data-particle {
              animation: light-data-particle 8s linear infinite;
            }
            .ai-aurora {
              animation: ai-aurora 11s ease-in-out infinite;
            }
            .light-neural-glow {
              animation: light-neural-glow 2.8s ease-in-out infinite;
            }
          `}),e.jsxs("div",{className:"fixed inset-0 pointer-events-none overflow-hidden z-0",children:[e.jsx("div",{className:"absolute top-1/5 left-1/3 w-96 h-96 ai-aurora rounded-full blur-3xl"}),e.jsx("div",{className:"absolute bottom-1/4 right-1/5 w-80 h-80 ai-aurora rounded-full blur-3xl",style:{animationDelay:"4s"}}),e.jsx("div",{className:"absolute top-2/3 left-1/6 w-64 h-64 ai-aurora rounded-full blur-2xl",style:{animationDelay:"8s"}}),Array.from({length:25}).map((a,t)=>e.jsx("div",{className:`light-neural-glow absolute ${t%6===0?"w-2 h-2 bg-blue-400/60 rounded-full":t%6===1?"w-1.5 h-1.5 bg-purple-400/60 rounded-full":t%6===2?"w-2 h-2 bg-cyan-400/60 rounded-full":t%6===3?"w-1 h-1 bg-green-400/60 rounded-full":t%6===4?"w-1.5 h-1.5 bg-teal-400/60 rounded-full":"w-2 h-2 bg-indigo-400/60 rounded-full"}`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDelay:`${Math.random()*2.8}s`,animationDuration:`${2.8+Math.random()*1.5}s`}},`light-neural-${t}`)),Array.from({length:15}).map((a,t)=>e.jsx("div",{className:`light-data-particle absolute w-1 h-1 ${t%5===0?"bg-blue-300/50":t%5===1?"bg-purple-300/50":t%5===2?"bg-cyan-300/50":t%5===3?"bg-green-300/50":"bg-teal-300/50"} rounded-full`,style:{left:`${Math.random()*100}%`,animationDelay:`${Math.random()*8}s`,animationDuration:`${8+Math.random()*3}s`}},`light-data-${t}`)),Array.from({length:8}).map((a,t)=>e.jsx("div",{className:`light-ai-float absolute ${t%4===0?"w-3 h-3 bg-gradient-to-br from-blue-200/50 to-purple-200/50":t%4===1?"w-2.5 h-2.5 bg-gradient-to-br from-cyan-200/50 to-teal-200/50":t%4===2?"w-3 h-3 bg-gradient-to-br from-green-200/50 to-blue-200/50":"w-2.5 h-2.5 bg-gradient-to-br from-indigo-200/50 to-violet-200/50"} rounded-full blur-sm`,style:{left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animationDuration:`${6+Math.random()*2}s`,animationDelay:`${Math.random()*6}s`}},`light-ai-${t}`))]})]}),e.jsxs("div",{className:"relative z-10",children:[e.jsxs("div",{className:"max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8",children:[e.jsx("div",{className:"bg-white dark:bg-gray-800 rounded-lg p-6 mb-8 shadow-sm border border-gray-200 dark:border-gray-700",children:e.jsxs("div",{className:"flex items-center justify-between mb-4",children:[e.jsxs("div",{className:"flex items-center",children:[e.jsx(h,{className:"h-8 w-8 text-purple-500 mr-3"}),e.jsxs("div",{children:[e.jsx("h1",{className:"text-3xl font-bold text-gray-900 dark:text-gray-100",children:"Coin Redemption Store"}),e.jsx("p",{className:"text-gray-600 dark:text-gray-400",children:"Exchange your hard-earned coins for amazing rewards!"})]})]}),e.jsxs("div",{className:"flex items-center bg-gradient-to-r from-yellow-100 to-orange-100 dark:from-yellow-900/30 dark:to-orange-900/30 px-6 py-3 rounded-lg border border-yellow-200 dark:border-yellow-700",children:[e.jsx(x,{className:"h-6 w-6 text-yellow-600 dark:text-yellow-400 mr-2"}),e.jsx("span",{className:"text-xl font-bold text-yellow-800 dark:text-yellow-200",children:(r==null?void 0:r.coins)||0}),e.jsx("span",{className:"text-sm text-yellow-600 dark:text-yellow-400 ml-1",children:"coins"})]})]})}),e.jsx("div",{className:"mb-8",children:e.jsx("div",{className:"flex flex-wrap gap-3",children:_.map(a=>e.jsx("button",{onClick:()=>X(a),className:`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 capitalize ${u===a?"bg-blue-600 text-white shadow-md":"bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-600"}`,children:a==="all"?"All Items":a},a))})}),e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",children:v.map(a=>e.jsxs("div",{className:`bg-white dark:bg-gray-800 rounded-lg overflow-hidden shadow-sm border border-gray-200 dark:border-gray-700 transition-all duration-200 hover:shadow-md hover:scale-[1.02] ${a.inStock?"":"opacity-60"}`,children:[e.jsxs("div",{className:"relative",children:[e.jsx("img",{src:a.imageUrl,alt:a.name,className:"w-full h-48 object-cover"}),!a.inStock&&e.jsx("div",{className:"absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center",children:e.jsx("span",{className:"text-white font-bold text-lg",children:"Out of Stock"})}),e.jsx("div",{className:"absolute top-3 left-3",children:e.jsx("span",{className:`px-2 py-1 rounded-full text-xs font-medium ${I(a.category)}`,children:a.category})}),e.jsxs("div",{className:"absolute top-3 right-3 flex items-center bg-white dark:bg-gray-800 px-2 py-1 rounded-full",children:[e.jsx(H,{className:"h-3 w-3 text-yellow-500 mr-1"}),e.jsx("span",{className:"text-xs font-medium text-gray-900 dark:text-gray-100",children:a.popularity})]})]}),e.jsxs("div",{className:"p-6",children:[e.jsx("h3",{className:"text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2",children:a.name}),e.jsx("p",{className:"text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2",children:a.description}),e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{className:"flex items-center",children:[e.jsx(x,{className:"h-5 w-5 text-yellow-500 mr-1"}),e.jsx("span",{className:"text-xl font-bold text-gray-900 dark:text-gray-100",children:a.coinsCost}),e.jsx("span",{className:"text-sm text-gray-500 dark:text-gray-400 ml-1",children:"coins"})]}),e.jsxs("button",{onClick:()=>B(a),disabled:!a.inStock||((r==null?void 0:r.coins)||0)<a.coinsCost,className:`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center ${a.inStock&&((r==null?void 0:r.coins)||0)>=a.coinsCost?"bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-md":"bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed"}`,children:[e.jsx(Q,{className:"h-4 w-4 mr-1"}),"Redeem"]})]})]})]},a._id))}),v.length===0&&e.jsxs("div",{className:"text-center py-12",children:[e.jsx(h,{className:"h-16 w-16 mx-auto mb-4 text-gray-400"}),e.jsx("h3",{className:"text-lg font-medium text-gray-900 dark:text-gray-100 mb-2",children:"No items found"}),e.jsx("p",{className:"text-gray-600 dark:text-gray-400",children:"Try selecting a different category"})]})]}),Y&&o&&e.jsx("div",{className:"fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50",children:e.jsx("div",{className:"bg-white dark:bg-gray-800 rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto",children:e.jsxs("div",{className:"p-6",children:[e.jsxs("h3",{className:"text-xl font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center",children:[e.jsx(h,{className:"h-6 w-6 mr-2 text-purple-500"}),"Redeem ",o.name]}),e.jsxs("div",{className:"mb-6",children:[e.jsx("img",{src:o.imageUrl,alt:o.name,className:"w-full h-32 object-cover rounded-lg mb-3"}),e.jsxs("div",{className:"flex items-center justify-between mb-2",children:[e.jsx("span",{className:"text-lg font-semibold text-gray-900 dark:text-gray-100",children:"Total Cost:"}),e.jsxs("div",{className:"flex items-center",children:[e.jsx(x,{className:"h-5 w-5 text-yellow-500 mr-1"}),e.jsx("span",{className:"text-xl font-bold text-gray-900 dark:text-gray-100",children:o.coinsCost*c}),e.jsx("span",{className:"text-sm text-gray-500 dark:text-gray-400 ml-1",children:"coins"})]})]}),e.jsxs("div",{className:"mb-4",children:[e.jsx("label",{className:"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2",children:"Quantity:"}),e.jsx("input",{type:"number",min:"1",max:"10",value:c,onChange:a=>k(parseInt(a.target.value)||1),className:"w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"})]})]}),e.jsxs("div",{className:"space-y-4 mb-6",children:[e.jsxs("h4",{className:"text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center",children:[e.jsx(J,{className:"h-5 w-5 mr-2 text-green-500"}),"Delivery Address"]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{children:[e.jsx("label",{className:"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1",children:"Full Name *"}),e.jsxs("div",{className:"relative",children:[e.jsx(E,{className:"absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400"}),e.jsx("input",{type:"text",value:s.fullName,onChange:a=>n({...s,fullName:a.target.value}),className:"w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100",placeholder:"John Doe"})]})]}),e.jsxs("div",{children:[e.jsx("label",{className:"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1",children:"Phone *"}),e.jsxs("div",{className:"relative",children:[e.jsx(G,{className:"absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400"}),e.jsx("input",{type:"tel",value:s.phone,onChange:a=>n({...s,phone:a.target.value}),className:"w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100",placeholder:"+1234567890"})]})]})]}),e.jsxs("div",{children:[e.jsx("label",{className:"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1",children:"Address *"}),e.jsxs("div",{className:"relative",children:[e.jsx(L,{className:"absolute left-3 top-3 h-4 w-4 text-gray-400"}),e.jsx("textarea",{value:s.address,onChange:a=>n({...s,address:a.target.value}),rows:3,className:"w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100",placeholder:"123 Main Street, Apartment 4B"})]})]}),e.jsxs("div",{className:"grid grid-cols-3 gap-4",children:[e.jsxs("div",{children:[e.jsx("label",{className:"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1",children:"City *"}),e.jsx("input",{type:"text",value:s.city,onChange:a=>n({...s,city:a.target.value}),className:"w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100",placeholder:"New York"})]}),e.jsxs("div",{children:[e.jsx("label",{className:"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1",children:"State *"}),e.jsx("input",{type:"text",value:s.state,onChange:a=>n({...s,state:a.target.value}),className:"w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100",placeholder:"NY"})]}),e.jsxs("div",{children:[e.jsx("label",{className:"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1",children:"PIN Code *"}),e.jsx("input",{type:"text",value:s.pincode,onChange:a=>n({...s,pincode:a.target.value}),className:"w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100",placeholder:"10001"})]})]})]}),e.jsxs("div",{className:"flex space-x-4",children:[e.jsx("button",{onClick:()=>g(!1),className:"flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors",children:"Cancel"}),e.jsx("button",{onClick:q,disabled:w,className:"flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center",children:w?e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"}),"Processing..."]}):e.jsxs(e.Fragment,{children:[e.jsx(K,{className:"h-4 w-4 mr-2"}),"Confirm Redemption"]})})]})]})})})]})]})};export{ae as default};
