import{c as w,d as M,C as L}from"./index-Ca9tJOKt.js";import{j as e,a as j,R as v}from"./vendor-react-DS7komj4.js";import{C as $}from"./chevron-up-Bcpx1ruS.js";import{M as S,r as E,a as F}from"./vendor-markdown-CHovuxvs.js";import{C as z}from"./check-DowVW28k.js";import{C as D}from"./copy-CAONjMXc.js";import{B as A,I as P,L as R}from"./list-kIohLVkb.js";import{C as _}from"./code-2-4FA-eRZx.js";/**
 * @license lucide-react v0.344.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const q=w("Link2",[["path",{d:"M9 17H7A5 5 0 0 1 7 7h2",key:"8i5ue5"}],["path",{d:"M15 7h2a5 5 0 1 1 0 10h-2",key:"1b9ql8"}],["line",{x1:"8",x2:"16",y1:"12",y2:"12",key:"1jonct"}]]);/**
 * @license lucide-react v0.344.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const K=w("Pin",[["line",{x1:"12",x2:"12",y1:"17",y2:"22",key:"1jrz49"}],["path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z",key:"13yl11"}]]),O=({score:t,upvoted:s,downvoted:r,disabled:o,loading:m,onVote:i,size:c="md",horizontal:n})=>{const l=c==="md"?"h-5 w-5":"h-4 w-4",x=`inline-flex items-center justify-center rounded-lg transition-colors focus-visible:outline-none
    ${c==="md"?"h-8 w-8":"h-7 w-7"} disabled:cursor-not-allowed disabled:opacity-50`;return e.jsxs("div",{className:`flex items-center ${n?"flex-row gap-1":"flex-col gap-0.5"}`,"aria-busy":m,children:[e.jsx("button",{type:"button","aria-label":"Upvote","aria-pressed":s,title:o?"Log in to vote":"Upvote",disabled:o||m,onClick:d=>{d.preventDefault(),d.stopPropagation(),i("up")},className:`${x} ${s?"bg-gold-400 text-ink-950":"text-gray-400 hover:bg-gold-400/15 hover:text-gold-600 dark:hover:text-gold-300"}`,children:e.jsx($,{className:l,strokeWidth:2.5})}),e.jsx("span",{className:`min-w-[1.5rem] text-center text-sm font-bold tabular-nums ${s?"text-gold-600 dark:text-gold-300":r?"text-red-500":"text-gray-700 dark:text-gray-200"}`,"aria-label":`Score ${t}`,children:t}),e.jsx("button",{type:"button","aria-label":"Downvote","aria-pressed":r,title:o?"Log in to vote":"Downvote",disabled:o||m,onClick:d=>{d.preventDefault(),d.stopPropagation(),i("down")},className:`${x} ${r?"bg-red-500 text-white":"text-gray-400 hover:bg-red-500/10 hover:text-red-500"}`,children:e.jsx(M,{className:l,strokeWidth:2.5})})]})};function u(t){return t==null||typeof t=="boolean"?"":typeof t=="string"||typeof t=="number"?String(t):Array.isArray(t)?t.map(u).join(""):v.isValidElement(t)?u(t.props.children):""}const B=({children:t})=>{var c,n;const[s,r]=j.useState(!1),o=v.Children.toArray(t)[0],m=((n=/language-([\w+#-]+)/.exec(((c=o==null?void 0:o.props)==null?void 0:c.className)||""))==null?void 0:n[1])||"",i=async()=>{try{await navigator.clipboard.writeText(u(t).replace(/\n$/,""))}catch{const l=document.createElement("textarea");l.value=u(t),document.body.appendChild(l),l.select();try{document.execCommand("copy")}catch{}document.body.removeChild(l)}r(!0),setTimeout(()=>r(!1),1800)};return e.jsxs("div",{className:"cm-code group relative my-4 overflow-hidden rounded-xl border border-gray-200 dark:border-white/10",children:[e.jsxs("div",{className:"flex items-center justify-between border-b border-gray-200 bg-gray-50 px-3 py-1.5 dark:border-white/10 dark:bg-white/[0.03]",children:[e.jsx("span",{className:"text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400",children:m||"code"}),e.jsxs("button",{type:"button",onClick:i,"aria-label":s?"Copied":"Copy code",className:"inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-gray-500 transition-colors hover:bg-gold-400/15 hover:text-gold-700 dark:text-gray-400 dark:hover:text-gold-300",children:[s?e.jsx(z,{className:"h-3.5 w-3.5 text-emerald-500"}):e.jsx(D,{className:"h-3.5 w-3.5"}),s?"Copied":"Copy"]})]}),e.jsx("pre",{className:"m-0 overflow-x-auto bg-[#fafaf9] p-4 text-[13px] leading-relaxed dark:bg-[#0b0b0b]",children:t})]})},I=`
.cm-md { overflow-wrap: anywhere; font-size: 15px; line-height: 1.7; }
.cm-md > *:first-child { margin-top: 0; }
.cm-md > *:last-child { margin-bottom: 0; }
.cm-md p { margin: 0.75em 0; }
.cm-md h1, .cm-md h2, .cm-md h3, .cm-md h4 { font-weight: 700; line-height: 1.3; margin: 1.4em 0 0.5em; }
.cm-md h1 { font-size: 1.5em; } .cm-md h2 { font-size: 1.3em; } .cm-md h3 { font-size: 1.12em; } .cm-md h4 { font-size: 1em; }
.cm-md ul { list-style: disc; padding-left: 1.4em; margin: 0.75em 0; }
.cm-md ol { list-style: decimal; padding-left: 1.4em; margin: 0.75em 0; }
.cm-md li { margin: 0.25em 0; }
.cm-md li > p { margin: 0.25em 0; }
.cm-md a { color: #A16207; text-decoration: underline; text-underline-offset: 3px; }
.dark .cm-md a { color: #FDE047; }
.cm-md blockquote { margin: 1em 0; padding: 0.15em 1em; border-left: 3px solid #F5C518; background: rgba(245,197,24,0.07); border-radius: 0 8px 8px 0; }
.cm-md hr { border: 0; border-top: 1px solid rgba(128,128,128,0.25); margin: 1.5em 0; }
.cm-md :not(pre) > code { padding: 0.15em 0.4em; border-radius: 6px; font-size: 0.88em; background: rgba(245,197,24,0.14); color: #854D0E; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.dark .cm-md :not(pre) > code { background: rgba(245,197,24,0.12); color: #FDE047; }
.cm-md pre code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: transparent; padding: 0; white-space: pre; }
.cm-md table { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; margin: 1em 0; font-size: 0.92em; }
.cm-md th, .cm-md td { border: 1px solid rgba(128,128,128,0.25); padding: 0.45em 0.8em; text-align: left; }
.cm-md th { background: rgba(245,197,24,0.1); font-weight: 600; }
.cm-md img { max-width: 100%; border-radius: 8px; }
.cm-md input[type=checkbox] { margin-right: 0.4em; accent-color: #F5C518; }
/* syntax highlight (light) */
.cm-md .hljs { color: #24292e; }
.cm-md .hljs-comment, .cm-md .hljs-quote { color: #6a737d; font-style: italic; }
.cm-md .hljs-keyword, .cm-md .hljs-selector-tag, .cm-md .hljs-literal, .cm-md .hljs-doctag { color: #b3261e; }
.cm-md .hljs-string, .cm-md .hljs-regexp, .cm-md .hljs-addition { color: #0a6b3b; }
.cm-md .hljs-number, .cm-md .hljs-symbol, .cm-md .hljs-bullet { color: #a16207; }
.cm-md .hljs-title, .cm-md .hljs-section, .cm-md .hljs-title.function_, .cm-md .hljs-title.class_ { color: #6f42c1; }
.cm-md .hljs-built_in, .cm-md .hljs-type, .cm-md .hljs-attr, .cm-md .hljs-attribute { color: #005cc5; }
.cm-md .hljs-variable, .cm-md .hljs-template-variable, .cm-md .hljs-params { color: #24292e; }
.cm-md .hljs-meta { color: #735c0f; }
.cm-md .hljs-deletion { color: #b31d28; }
/* syntax highlight (dark, gold flavoured) */
.dark .cm-md .hljs { color: #e7e5e4; }
.dark .cm-md .hljs-comment, .dark .cm-md .hljs-quote { color: #78716c; }
.dark .cm-md .hljs-keyword, .dark .cm-md .hljs-selector-tag, .dark .cm-md .hljs-literal, .dark .cm-md .hljs-doctag { color: #FDE047; }
.dark .cm-md .hljs-string, .dark .cm-md .hljs-regexp, .dark .cm-md .hljs-addition { color: #86efac; }
.dark .cm-md .hljs-number, .dark .cm-md .hljs-symbol, .dark .cm-md .hljs-bullet { color: #fdba74; }
.dark .cm-md .hljs-title, .dark .cm-md .hljs-section, .dark .cm-md .hljs-title.function_, .dark .cm-md .hljs-title.class_ { color: #93c5fd; }
.dark .cm-md .hljs-built_in, .dark .cm-md .hljs-type, .dark .cm-md .hljs-attr, .dark .cm-md .hljs-attribute { color: #c4b5fd; }
.dark .cm-md .hljs-variable, .dark .cm-md .hljs-template-variable, .dark .cm-md .hljs-params { color: #e7e5e4; }
.dark .cm-md .hljs-meta { color: #fcd34d; }
.dark .cm-md .hljs-deletion { color: #fca5a5; }
`,T=({content:t,className:s=""})=>e.jsxs("div",{className:`cm-md text-gray-800 dark:text-gray-200 ${s}`,children:[e.jsx("style",{children:I}),e.jsx(S,{remarkPlugins:[F],rehypePlugins:[[E,{detect:!0,ignoreMissing:!0}]],components:{pre:({children:r})=>e.jsx(B,{children:r}),a:({href:r,children:o})=>e.jsx("a",{href:r,target:"_blank",rel:"noopener noreferrer nofollow",children:o})},children:t})]}),Q=({id:t,label:s,value:r,onChange:o,placeholder:m,rows:i=6,required:c,maxLength:n=2e4})=>{const[l,x]=j.useState("write"),d=j.useRef(null),h=(a,g=a,y="text")=>{const p=d.current;if(!p)return;const{selectionStart:b,selectionEnd:k}=p,f=r.slice(b,k)||y,N=r.slice(0,b)+a+f+g+r.slice(k);o(N),requestAnimationFrame(()=>{p.focus(),p.setSelectionRange(b+a.length,b+a.length+f.length)})},C=[{icon:A,label:"Bold",run:()=>h("**")},{icon:P,label:"Italic",run:()=>h("*")},{icon:L,label:"Inline code",run:()=>h("`","`","code")},{icon:_,label:"Code block",run:()=>h("\n```python\n","\n```\n","your code here")},{icon:R,label:"List",run:()=>h(`
- `,"","item")},{icon:q,label:"Link",run:()=>h("[","](https://)","link text")}];return e.jsxs("div",{className:"overflow-hidden rounded-xl border border-gray-300 bg-white focus-within:border-gold-500 focus-within:ring-2 focus-within:ring-gold-500/30 dark:border-white/15 dark:bg-ink-900",children:[e.jsxs("div",{className:"flex items-center justify-between border-b border-gray-200 bg-gray-50 px-2 dark:border-white/10 dark:bg-white/[0.03]",children:[e.jsx("div",{role:"tablist","aria-label":`${s} mode`,className:"flex",children:["write","preview"].map(a=>e.jsxs("button",{type:"button",role:"tab","aria-selected":l===a,onClick:()=>x(a),className:`relative px-3 py-2 text-sm font-semibold capitalize transition-colors ${l===a?"text-gold-700 dark:text-gold-300":"text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"}`,children:[a,l===a&&e.jsx("span",{className:"absolute inset-x-2 -bottom-px h-0.5 rounded bg-gold-500"})]},a))}),l==="write"&&e.jsx("div",{className:"flex items-center gap-0.5",children:C.map(({icon:a,label:g,run:y})=>e.jsx("button",{type:"button",onClick:y,"aria-label":g,title:g,className:"rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gold-400/15 hover:text-gold-700 dark:text-gray-400 dark:hover:text-gold-300",children:e.jsx(a,{className:"h-4 w-4"})},g))})]}),l==="write"?e.jsxs(e.Fragment,{children:[e.jsx("label",{htmlFor:t,className:"sr-only",children:s}),e.jsx("textarea",{id:t,ref:d,rows:i,value:r,required:c,maxLength:n,onChange:a=>o(a.target.value),placeholder:m,className:"block w-full resize-y border-0 bg-transparent px-4 py-3 font-mono text-sm leading-relaxed text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0 dark:text-gray-100"})]}):e.jsx("div",{className:"min-h-[8rem] px-4 py-3",role:"tabpanel","aria-label":"Preview",children:r.trim()?e.jsx(T,{content:r}):e.jsx("p",{className:"text-sm italic text-gray-500 dark:text-gray-400",children:"Nothing to preview yet."})}),e.jsxs("div",{className:"flex items-center justify-between border-t border-gray-200 px-3 py-1.5 text-[11px] text-gray-500 dark:border-white/10 dark:text-gray-400",children:[e.jsx("span",{children:"Markdown supported · fenced code blocks get syntax highlighting"}),e.jsxs("span",{className:"tabular-nums",children:[r.length.toLocaleString(),"/",n.toLocaleString()]})]})]})};export{Q as C,q as L,T as M,K as P,O as V};
