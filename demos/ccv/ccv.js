/*!
The MIT License

Copyright © 2010-2024 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

*/
(()=>{var nf=Object.defineProperty;var ke=(n,t)=>()=>(n&&(t=n(n=0)),t);var qr=(n,t)=>{for(var e in t)nf(n,e,{get:t[e],enumerable:!0})};function Dh(n){let t=[],e=[],i=0,s=null,r=U=>(t.push({id:`e${i++}`,flow:s,...U}),t[t.length-1]),o=r({tier:0,name:'request: "Why does decode slow down as the KV cache grows?" (3 tokens drawn)',t0:0,t1:0,parent:null,comp:"b.sdk",hw:["cpu","nic","gpu"]}),a=0,l=(U,C,V,$,z=["cpu"])=>{let K=r({tier:2,name:U,t0:a,t1:a+C,parent:$,comp:V,hw:z});return a+=C,K};s="f.in",l("Locust task: the request to send",20,"b.locust",o.id),l("send_one: 2 messages, max_tokens 64",30,"b.send_one",o.id),l("SDK builds the HTTP request",40,"b.sdk",o.id),l("client send (SDK -> transport)",120,"b.transport",o.id,["cpu","nic"]),l("network: request frame over the bridge",60,"b.eth0",o.id,["nic"]),l("ASGI receives, headers sent back early",100,"b.asgi",o.id),l("request validation (ChatCompletionRequest)",40,"b.validate",o.id),l("message parsing (2 turns)",30,"b.parse",o.id),l("chat template (Jinja)",200,"b.template",o.id),l("tokenize (34 tokens)",200,"b.tokenizer",o.id),l("LLM API enqueue",150,"b.llm_api",o.id),l("executor proxy submit",40,"b.proxy",o.id),l("ZMQ request socket",50,"b.ipc_req",o.id),l("worker submit (LlmRequest)",40,"b.worker",o.id);let h=[["input RMSNorm",[["rmsnorm_kernel",6,3,1,"mem"]]],["QKV linear",[["gemm_bf16_128x64",40,9,12,"gemm"]]],["attention",[["fmha_prefill / xqa_decode",55,14,14,"attn"],["kv_cache_write",8,2,4,"mem"]]],["O linear",[["gemm_bf16_128x64",28,7,7,"gemm"]]],["post-attn RMSNorm",[["fused_add_rmsnorm",6,3,1,"mem"]]],["gate-up linear",[["gemm_bf16_256x128",90,22,34,"gemm"]]],["SiLU x mul",[["silu_and_mul",10,4,18,"mem"]]],["down linear",[["gemm_bf16_128x64",70,16,9,"gemm"]]]],c=0;for(let U=0;U<3;U++){let C=U===0;s=C?"f.prefill":"f.decode";let V=r({tier:1,name:C?"iteration 1: prefill (34 tokens, KV built)":`iteration ${U+1}: decode (1 token)`,t0:a,t1:0,parent:o.id,comp:"b.scheduler",hw:["cpu","gpu"]});if(l("fetch new requests",40+(C?n:0),"b.fetch",V.id),l(C?"schedule: admit request, allocate 2 KV blocks":"schedule: continue decode",50,"b.scheduler",V.id),C){let lt={id:`x${e.length}`,flow:s,t0:a,t1:a+25,from:"ram",to:"vram",bytes:2304,what:"token ids + positions (HtoD)"};e.push(lt)}else e.push({id:`x${e.length}`,flow:s,t0:a,t1:a+12,from:"ram",to:"vram",bytes:512,what:"next token id (HtoD)"});l(C?"KV cache: allocate 2 blocks":"KV cache: append slot",20,"b.kv_cache",V.id);let $=l(C?"model forward (prefill)":"model forward (decode)",0,"b.forward",V.id,["cpu","gpu"]);$.t0=a;for(let lt=0;lt<2;lt++){let nt=r({tier:3,name:`decoder layer ${lt} of 24`,t0:a,t1:0,parent:$.id,comp:"b.forward",hw:["gpu"]});for(let[mt,Ot]of h){let Wt=r({tier:4,name:mt,t0:a,t1:0,parent:nt.id,comp:"b.forward",hw:["cpu","gpu"]});for(let[Z,ut,It,gt,rt]of Ot){let pt=C?ut:It,ot=Math.min(36,gt),xt=rt==="gemm"?gt*.9:.2;r({tier:5,name:Z,t0:a+4,t1:a+4+pt,cpuT:a,parent:Wt.id,comp:"b.forward",hw:["gpu","vram","l2"],gpu:{grid:gt,sms:ot,kind:rt,dramMB:+(xt+(C?.6:.05)).toFixed(2),l2MB:+(xt*1.4).toFixed(2),occ:rt==="gemm"?.42:.2,profiled:U===1},launch:"cudaLaunchKernelExC"}),a+=pt+6}Wt.t1=a}nt.t1=a}let z=r({tier:4,name:"LM head",t0:a,t1:0,parent:$.id,comp:"b.forward",hw:["cpu","gpu"]});r({tier:5,name:"gemm_bf16_lm_head",t0:a+4,t1:a+4+(C?60:30),cpuT:a,parent:z.id,comp:"b.forward",hw:["gpu","vram","l2"],gpu:{grid:36,sms:36,kind:"gemm",dramMB:136,l2MB:140,occ:.6,profiled:U===1},launch:"cudaLaunchKernelExC"}),a+=C?70:40,z.t1=a,$.t1=a,l("sample (greedy) on GPU",30,"b.sampler",V.id,["gpu"]),e.push({id:`x${e.length}`,flow:s,t0:a,t1:a+10,from:"vram",to:"ram",bytes:256,what:"sampled token (DtoH)"}),l("token update",35,"b.update",V.id),V.t1=a;let K=a,G=s;s="f.out",l("responses -> ZMQ",45,"b.responses",V.id),l("ZMQ result socket",30,"b.ipc_rsp",V.id),l("detokenize",50,"b.detokenize",V.id),l("SSE post-processor: 1 event",30,"b.postprocess",V.id),l("ASGI sends the SSE frame",20,"b.asgi",V.id),l("network: SSE frame to the client",50,"b.eth0",V.id,["nic"]),l("HTTP transport: body read",20,"b.transport",V.id,["cpu","nic"]),l("SDK yields the token",60,"b.sdk",V.id),c=a,a=K,s=G}a=Math.max(a,c),s="f.out",l("send_one: protocol complete (done: length)",10,"b.send_one",o.id),o.t1=a;let u=a,p=[];for(let U=0;U<=u;U+=100){let C=t.filter(z=>z.tier===5&&z.t0<U+100&&z.t1>U),V=C.reduce((z,K)=>z+(Math.min(K.t1,U+100)-Math.max(K.t0,U)),0)/100,$=C.length?C.reduce((z,K)=>z+K.gpu.sms,0)/C.length:0;p.push({t:U,smActive:Math.round(Math.min(1,V)*$),dram:Math.min(.92,V*(C.some(z=>z.gpu.kind==="gemm")?.85:.4)),pcie:e.some(z=>z.t0<U+100&&z.t1>U)?.03:0,gpuUtil:Math.min(1,V),cpu:C.length?.35:.6,vramGiB:9.4})}let d=U=>p.map((C,V)=>+U(C,V).toFixed(3)),g=(U,C)=>C*(.5+.5*Math.sin(U*1.7)),x=[{id:"c.client",project:"ie-i02a",service:"client",image:"ie-client:i01-l2",state:"running",health:"healthy",networks:["ie-i02a_default"],memLimit:2*2**30,cpu:d((U,C)=>6+g(C,4)),mem:d(()=>182*2**20),rx:d((U,C)=>900+g(C,600)),tx:d((U,C)=>300+g(C,200))},{id:"c.server",project:"ie-i02a",service:"server",image:"ie-trtllm:1.2.1-nvml",state:"running",health:"healthy",networks:["ie-i02a_default"],memLimit:32*2**30,cpu:d(U=>100*(U.cpu+.4)),mem:d(()=>5.1*2**30),rx:d((U,C)=>400+g(C,300)),tx:d((U,C)=>1200+g(C,900)),gpu:{mib:9626,program:"python3 (executor worker)",pid:412,util:d(U=>100*U.gpuUtil),vramGiB:d(U=>U.vramGiB)}},{id:"c.capture",project:"ie-i02a",service:"capture",image:"ie-capture:tcpdump-4.99.4",state:"running",health:null,sharesNetnsWith:"c.server",memLimit:512*2**20,cpu:d((U,C)=>1+g(C,1)),mem:d(()=>14*2**20)},{id:"c.prometheus",project:"ie-tools",service:"prometheus",image:"prom/prometheus:v3",state:"running",health:"healthy",networks:["ie-tools"],memLimit:1*2**30,cpu:d((U,C)=>2+g(C,1.5)),mem:d(()=>210*2**20)},{id:"c.grafana",project:"ie-tools",service:"grafana",image:"grafana/grafana:11",state:"running",health:"healthy",networks:["ie-tools"],memLimit:1*2**30,cpu:d((U,C)=>1+g(C,.8)),mem:d(()=>160*2**20)},{id:"c.dcgm",project:"ie-tools",service:"dcgm-exporter",image:"nvidia/dcgm-exporter:4",state:"running",health:"healthy",networks:["ie-tools"],memLimit:512*2**20,cpu:d((U,C)=>3+g(C,1)),mem:d(()=>90*2**20)},{id:"c.nodeexp",project:"ie-tools",service:"node-exporter",image:"prom/node-exporter:v1",state:"running",health:null,networks:["host"],memLimit:256*2**20,cpu:d((U,C)=>.5+g(C,.4)),mem:d(()=>22*2**20)}],m=t.filter(U=>U.tier===2),f=U=>m.find(C=>U.test(C.name)),w=U=>m.filter(C=>U.test(C.name)),b=w(/^SDK yields the token/),M=w(/^network: SSE frame/),O=w(/^sample \(greedy\)/),E=f(/^LLM API enqueue/),R=f(/^schedule:/),I=f(/^model forward \(prefill\)/),v=t.find(U=>U.tier===0),_=(U,C,V,$,z,K)=>({id:U,name:C,value:V,clock:$,formula:z,inputs:K.map(G=>G.id)}),P=[_("ttft.client","TTFT, client",b[0].t1-v.t0,"client","first token event - send",[v,b[0]]),_("ttft.wire","TTFT, wire",M[0].t0-v.t0,"wire","first SSE frame on eth0 - send",[v,M[0]]),_("ttft.engine","TTFT, engine",O[0].t1-E.t0,"engine","first_token_time - arrival_time",[E,O[0]]),_("queue","Queue",R.t0-E.t0,"engine","first_scheduled_time - arrival_time",[E,R]),_("prefill","Prefill forward",I.t1-I.t0,"engine","model forward (prefill) span",[I]),_("itl.client","Mean ITL, client",(b.at(-1).t1-b[0].t1)/(b.length-1),"client","(last token - first token) / (tokens - 1)",b),_("e2e.client","End-to-end, client",v.t1-v.t0,"client","[DONE] - send",[v])];return{END:u,EXEC:t,TRANSFERS:e,SAMPLES:p,CONTAINERS:x,METRICS:P}}function Fh(n){if(n===ls)return;let t=os[n];for(let e of["EXEC","TRANSFERS","CONTAINERS","METRICS"])Aa[e].forEach((i,s)=>Object.assign(i,t[e][s]));as.splice(0,as.length,...t.SAMPLES),Oe=t.END,ls=n,Ca=n==="baseline"?"queued":"baseline"}var Pi,ir,Yr,Sa,Ea,Nh,Uh,Ta,kh,os,Aa,nn,cs,as,Oh,Zr,Oe,ls,Ca,Bh,un,Ra=ke(()=>{Pi={execution:["request","iteration","phase","layer","module","kernel"],hardware:["system","node","device","unit","kernel traffic","SM internals"],architecture:["fleet","node","container","process","component","software layer"]},ir=[{execution:"request",hardware:"system",architecture:"container"},{execution:"iteration",hardware:"device",architecture:"process"},{execution:"phase",hardware:"device",architecture:"component"},{execution:"layer",hardware:"unit",architecture:"component"},{execution:"module",hardware:"unit",architecture:"component"},{execution:"kernel",hardware:"kernel traffic",architecture:"software layer"}],Yr=[{id:"fleet",tier:0,name:"fleet (one host)",parent:null},{id:"host",tier:1,name:"host: MPG Z390M, i9-9900K, RTX 5060 Ti",parent:"fleet"},{id:"c.client",tier:2,name:"client container",parent:"host"},{id:"c.net",tier:2,name:"network ie-i02a_default",parent:"host"},{id:"c.server",tier:2,name:"server container (trtllm-serve)",parent:"host"},{id:"c.capture",tier:2,name:"capture sidecar (tcpdump)",parent:"host"},{id:"c.prometheus",tier:2,name:"prometheus",parent:"host"},{id:"c.grafana",tier:2,name:"grafana",parent:"host"},{id:"c.dcgm",tier:2,name:"dcgm-exporter",parent:"host"},{id:"c.nodeexp",tier:2,name:"node-exporter",parent:"host"},{id:"p.client",tier:3,name:"client.py (OpenAI SDK)",parent:"c.client"},{id:"p.bridge",tier:3,name:"bridge / veth",parent:"c.net"},{id:"p.http",tier:3,name:"trtllm-serve: HTTP + LLM API",parent:"c.server"},{id:"p.worker",tier:3,name:"executor worker (MPI-spawned)",parent:"c.server"},...[["locust","Locust user","locust \xB7 gevent","p.client"],["send_one","send_one","scripts/chat_client.py","p.client"],["sdk","OpenAI SDK","openai \xB7 chat.completions stream","p.client"],["transport","HTTP transport","httpx2 HTTPTransport + ObservedTransport","p.client"],["eth0","bridge \u2192 eth0","veth pair \xB7 tcpdump","p.bridge"],["asgi","ASGI server","uvicorn + ServerArrivalTimeMiddleware","p.http"],["validate","request validation","FastAPI + pydantic","p.http"],["parse","message parsing","TensorRT-LLM serve","p.http"],["template","chat template","HF tokenizer Jinja template","p.http"],["tokenizer","tokenizer","HF fast tokenizer encode","p.http"],["llm_api","LLM API handoff","GenerationExecutor.generate_async","p.http"],["proxy","executor proxy","GenerationExecutorProxy.submit","p.http"],["postprocess","SSE post-processor","chat_stream_post_processor","p.http"],["detokenize","detokenizer","HF decode_incrementally","p.http"],["ipc_req","ZMQ request socket","pyzmq \xB7 pickle","p.http"],["ipc_rsp","ZMQ result socket","pyzmq \xB7 pickle","p.worker"],["worker","worker submit","BaseWorker \u2192 LlmRequest","p.worker"],["fetch","request queue","ExecutorRequestQueue","p.worker"],["scheduler","scheduler","capacity + micro-batch (C++)","p.worker"],["kv_cache","KV cache manager","KVCacheManager (C++ blocks)","p.worker"],["forward","model forward","PyTorchModelEngine \xB7 CUDA graphs","p.worker"],["sampler","sampler","TorchSampler","p.worker"],["update","token update","PyExecutor._update_requests","p.worker"],["responses","responses","PyExecutor._enqueue_responses","p.worker"],["gpu","GPU kernels","RTX 5060 Ti \xB7 CUDA","p.worker"],["kvpool","KV pool (VRAM)","blocks of 32 tokens","p.worker"]].map(([n,t,e,i])=>({id:"b."+n,tier:4,name:t,owner:e,parent:i})),{id:"sw.toolkit",tier:5,name:"toolkit: TRT-LLM Python, PyTorch ops",parent:"b.forward"},{id:"sw.runtime",tier:5,name:"runtime: CUDA runtime + driver",parent:"b.forward"},{id:"sw.device",tier:5,name:"device code: cuBLAS / attention kernels",parent:"b.forward"}],Sa=[{id:"sys",tier:0,name:"system: 1 node, 1 GPU",parent:null},{id:"board",tier:1,name:"MSI MPG Z390M GAMING EDGE AC",parent:"sys"},{id:"cpu",tier:2,kind:"cpu",name:"i9-9900K (8C/16T)",parent:"board"},{id:"ram",tier:2,kind:"ram",name:"DDR4 62 GiB",parent:"board"},{id:"pcie",tier:2,kind:"link",name:"PCIe gen 3 x8",parent:"board",ends:["cpu","gpu"]},{id:"dmi",tier:2,kind:"link",name:"DMI 3.0 x4",parent:"board",ends:["cpu","nvme"]},{id:"nvme",tier:2,kind:"nvme",name:"WD_BLACK SN7100",parent:"board"},{id:"nic",tier:2,kind:"nic",name:"veth / eth0",parent:"board"},{id:"gpu",tier:2,kind:"gpu",name:"RTX 5060 Ti (GB206)",parent:"board"},{id:"vram",tier:2,kind:"vram",name:"GDDR7 16 GiB",parent:"gpu"},...Array.from({length:8},(n,t)=>({id:`core${t}`,tier:3,kind:"core",name:`core ${t}`,parent:"cpu"})),{id:"l3",tier:3,kind:"cache",name:"L3 16 MiB (missing: not collected)",parent:"cpu"},...Array.from({length:36},(n,t)=>({id:`sm${t}`,tier:3,kind:"sm",name:`SM ${t}`,parent:"gpu"})),{id:"l2",tier:3,kind:"cache",name:"L2 32 MiB",parent:"gpu"},...Array.from({length:4},(n,t)=>({id:`mc${t}`,tier:3,kind:"mc",name:`memory controller ${t}`,parent:"gpu"})),{id:"ce0",tier:3,kind:"copy",name:"copy engine 0",parent:"gpu"},{id:"ce1",tier:3,kind:"copy",name:"copy engine 1",parent:"gpu"}],Ea=[["f.in","request in: client to the engine queue"],["f.prefill","prefill: build the KV cache, first token"],["f.decode","decode loop: one token per pass"],["f.out","stream out: token back to the user"]],Nh={"f.in":"#5aa9ff","f.prefill":"#ff7b72","f.decode":"#3fd0a0","f.out":"#f778ba"},Uh={"p.client":"#5aa9ff","p.bridge":"#9aa7b8","p.http":"#f2a541","p.worker":"#3fd0a0"},Ta=n=>{let t=new Map(Yr.map(i=>[i.id,i])),e=t.get(n);for(;e&&e.tier>3;)e=t.get(e.parent);return e?.tier===3?e.id:null},kh={"b.transport":{body:'{"model":"Qwen2.5-0.5B-Instruct","messages":[{"role":"system","content":"You are a concise assistant for an inference team."},{"role":"user","content":"Why does decode slow down as the KV cache grows?"}],"max_tokens":64,"stream":true}',bytes:412},"b.eth0":{direction:"client -> server",bytes:566,frame:"TCP PSH 566 B"},"b.asgi":{headers:`HTTP/1.1 200 OK
content-type: text/event-stream`,bytes:118},"b.template":{text:`<|im_start|>system
You are a concise assistant for an inference team.<|im_end|>
<|im_start|>user
Why does decode slow down as the KV cache grows?<|im_end|>
<|im_start|>assistant
`},"b.tokenizer":{prompt_token_ids:[151644,8948,198,2610,525,264,63594,17847,369,458,44378,2083,13,151645,198,151644,872,198,10234,1558,16895,6301,1495,438,279,84648,6594,11790,30,151645,198,151644,77091,198]},"b.llm_api":{request_id:3,sampling:{temperature:0,max_tokens:64,seed:0}},"b.ipc_req":{bytes:1840,frame:"ZMQ multipart: request + sampling params"},"b.scheduler":{table:[{cid:3,state:"GENERATION_IN_PROGRESS",prompt_len:34,kv_blocks:2}]},"b.sampler":{new_token_ids:[1576,279,6594]},"b.detokenize":{new_text:" Because"},"b.postprocess":{events:[`data: {"choices":[{"delta":{"content":" Because"}}]}

`]},"b.sdk":{event:{choices:[{delta:{content:" Because"}}]}}};os={baseline:Dh(0),queued:Dh(1e3)};for(let[n,t]of Object.entries(os)){let e=os[n==="baseline"?"queued":"baseline"];for(let i of t.METRICS)i.ref={ms:e.METRICS.find(s=>s.id===i.id).value/1e3,src:i.clock}}Aa=structuredClone(os.baseline),{EXEC:nn,TRANSFERS:cs,SAMPLES:as,CONTAINERS:Oh,METRICS:Zr}=Aa,Oe=Aa.END,ls="baseline",Ca="queued";Bh=n=>Ea.map(([t])=>t).filter(t=>nn.some(e=>e.tier===2&&e.comp===n&&e.flow===t)),un=new Map([...nn,...Yr,...Sa,...cs].map(n=>[n.id,n]))});function Gh(){let n={execution:Pi.execution.map((s,r)=>pn(r).map(o=>({t:o.t0,ref:o.id,label:o.name}))),hardware:[pn(0).map(s=>({t:s.t0,ref:s.id,label:"request (steps on the aligned execution tier)"})),pn(1).map(s=>({t:s.t0,ref:s.id,label:s.name+" (steps on the aligned execution tier)"})),cs.map(s=>({t:s.t0,ref:s.id,label:`${s.what}: ${s.bytes} B ${s.from} -> ${s.to}`})),pn(5).map(s=>({t:s.t0,ref:s.id,label:`${s.name} on ${s.gpu.sms} of 36 SMs`})),pn(5).filter(s=>s.gpu.profiled).map(s=>({t:s.t0,ref:s.id,label:`${s.name}: ${s.gpu.dramMB} MB DRAM (profiled)`})),pn(5).filter(s=>s.gpu.profiled).map(s=>({t:s.t0,ref:s.id,label:`${s.name}: SM details`}))],architecture:[pn(0).map(s=>({t:s.t0,ref:s.id,label:"request"})),pn(0).map(s=>({t:s.t0,ref:s.id,label:"request"})),Pa(2),Pa(3),Pa(4),pn(5).map(s=>({t:s.cpuT,ref:s.id,label:`toolkit -> ${s.launch} -> ${s.name}`}))]};for(let s of ar)for(let r of n[s])r.sort((o,a)=>o.t-a.t);let t=s=>pn(2).map(r=>({t:r.t0,ref:r.id,label:un.get($h(r.comp,s))?.name})),e={...n,architecture:n.architecture.map((s,r)=>r>=2&&r<=4?t(r):s)},i=[...nn,...cs].map(s=>({t:s.t0,ref:s.id})).sort((s,r)=>s.t-r.t);return{STOPS:n,ROWS:e,EVENTS:i}}function Me(){La||(La=!0,requestAnimationFrame(of))}function of(n){La=!1,D.session.mode==="live"?lf(n):rr=0,D.playing&&uf(n);let t=rf(),e={};for(let i of Na)e[i]=t[i]!==Hh[i];Hh=t;for(let i of Ia)try{i(D,e)}catch(s){reportError(s)}(D.playing||D.session.mode==="live")&&Me()}function Ua(n,t,e){let i=Pi[n][t],s=ir.find(r=>r[n]===i)??ir[Math.min(t,ir.length-1)];return Pi[e].indexOf(s[e])}function Ce(n,t){if(t=Math.max(0,Math.min(5,t)),D.focus=n,D.tiers[n]=t,ve=null,D.paired)for(let e of ar)e!==n&&(D.tiers[e]=Ua(n,t,e));D.bounds=ni(D.t),Me()}function ka(n){D.focus=n,Me()}function Oa(n){D.paired=n,n?Ce(D.focus,D.tiers[D.focus]):Me()}function Pn(n){D.world=n,Me()}function fn(n){Object.assign(D.dock,n),Me()}function Yh(n){D.t=n.t,D.sel=n.ref,D.metric=null,D.bounds=ni(D.t),D.head<Oe&&(D.follow=!1),ve=null,Me()}function or(n,t=!1){let e=t?Math.max(0,Da()-1):Da(),i=Ii(D.focus,e),s=!t&&i.length===1?Ii("execution",2):i,r=n>0?s.find(o=>o.t>D.t+1e-6&&o.t<=D.head):[...s].reverse().find(o=>o.t<D.t-1e-6);r&&Yh(r)}function af(n){let t=Xh[D.focus][Da()],e=t.findIndex(s=>s.ref===D.sel&&s.t===D.t),i=e>=0?t[e+n]:n>0?t.find(s=>s.t>D.t+1e-6):t.findLast(s=>s.t<D.t-1e-6);i&&i.t<=D.head&&Yh(i)}function sn(n){D.t=Math.max(0,Math.min(D.head,n)),D.head<Oe&&(D.follow=!1),ii(),Me()}function lf(n){let t=rr?Math.min(100,n-rr):0;rr=n,D.head=Math.min(Oe,D.head+Oe/sf*t/1e3),D.follow&&!D.playing&&(D.t=D.head,D.bounds=ni(D.t)),D.head>=Oe&&(D.session={...D.session,mode:"replay",live:{...D.session.live,done:!0}})}function Kr(n){n!==ls&&(Fh(n),{STOPS:Wh,ROWS:Xh,EVENTS:qh}=Gh()),rr=0,Rn.back=[],Rn.fwd=[],Fa(),D.sel=null,D.t=0,D.metric=null,D.head=Oe,D.bounds=ni(0)}function Zh(n,t){Kr(t),cr(),D.session={mode:"replay",rep:n,run:t,runB:null,live:null},D.head=Oe,D.follow=!0,D.t=0,D.sel=null,D.metric=null,D.world="rep",ii(),Me()}function jh(n,t,e={}){cr();let i=e.queue==="+1 ms"?"queued":"baseline";Kr(i),D.session={mode:"live",rep:n,run:i,runB:null,live:{action:t,options:e}},D.head=0,D.follow=!0,D.t=0,D.sel=null,D.metric=null,D.world="spine",Ce("execution",0),ii(),Me()}function Kh(n,t,e){Kr(t),cr(),D.session={mode:"compare",rep:n,run:t,runB:e,live:null,side:"A"},D.head=Oe,D.follow=!0,D.world="rep",ii(),Me()}function Jh(n){if(n===D.session.side)return;let{t,sel:e,metric:i}=D,s=nn.find(o=>o.tier===2&&o.t0<=t&&t<o.t1),r=s?(t-s.t0)/(s.t1-s.t0):0;cr(),Kr(n==="B"?D.session.runB:D.session.run),D.t=s?s.t0+r*(s.t1-s.t0):Math.min(t,Oe),D.sel=e,D.metric=i,D.bounds=ni(D.t),D.session={...D.session,side:n},Me()}function Qh(n){D.follow=n,n&&(D.t=D.head,ii()),Me()}function ed(){Rn.back.push(td()),Rn.fwd=[],Fa()}function nd(n,t){if(!n.length)return;t.push(td());let{tab:e,...i}=n.pop();Object.assign(D,i),D.dock={...D.dock,tab:e,open:!0},Fa(),ii(),Me()}function fe(n){(n!==D.sel||D.metric)&&ed();let t=un.get(n);D.sel=n,D.metric=null,t?.t0!=null&&(D.t=Math.min(t.t0,D.head)),ii(),Me()}function id(n){n!==D.metric&&ed();let t=Zr.find(e=>e.id===n);if(D.metric=n,t){let e=un.get(t.inputs[0]);D.t=Math.min(e.t0,D.head),D.sel=t.inputs.at(-1)}ii(),Me()}function ni(n){let t=un.get(D.sel);if(t?.tier===D.tiers.execution&&t.t0<=n&&n<t.t1)return[t.t0,t.t1];for(let e=D.tiers.execution;e>0;e--){let i=nn.find(s=>s.tier===e&&s.t0<=n&&s.t1>n);if(i)return[i.t0,i.t1]}return[0,Oe]}function si(){D.playing?cr():df()}function Va(n){D.pace=n,ve=null,Me()}function sd(n){D.rate=n,Me()}function df(){D.playing=!0,D.bounds=ni(D.t),jr=0,ve=null,Me()}function cr(){D.playing=!1,D.playEvent=null,Me()}function uf(n){let t=jr?Math.min(100,n-jr):0;jr=n;let e=D.bounds[0],i=Math.min(D.bounds[1],Math.max(e+1,D.head)),s=i-e,r=D.pace==="events"?Ha():null;if(!r||r.length<2){let o=D.t+s/cf*D.rate*t/1e3;o>=i&&(o=e+(o-e)%s),D.t=o,D.playEvent=nn.filter(a=>a.t0<=o&&a.t1>o).at(-1)?.id??null}else{if(!ve){let a=r.findIndex(l=>l.t>D.t+1e-6);ve={i:a<0?0:a,from:D.t,p:0}}for(ve.p+=hf*D.rate*t/1e3;ve.p>=1;)D.playEvent=r[ve.i]?.ref??null,ve.from=r[ve.i]?.t??e,ve.i=(ve.i+1)%r.length,ve.p-=1,ve.i===0&&(ve.from=e);let o=r[ve.i]?.t??e;D.t=ve.i===0&&ve.from>o?e:ve.from+(o-ve.from)*ve.p}}function Re(n=D.t){let t=nn.filter(x=>x.t0<=n&&x.t1>n),e=x=>t.filter(m=>m.tier===x).at(-1)??nn.filter(m=>m.tier===x&&m.t0<=n).at(-1),i=Pi.execution.map((x,m)=>e(m)),s=t.find(x=>x.tier===5),r=Math.min(as.length-1,Math.floor(n/100)),o=as[r],a=cs.filter(x=>x.t0<=n&&x.t1>n),l=i[2]?.comp??i[0]?.comp,h=[];for(let x=un.get(s?"sw.device":l);x;x=un.get(x.parent))h.unshift(x.id);let c=new Set(t.filter(x=>x.tier>=2).flatMap(x=>x.hw));if(s)for(let x=0;x<s.gpu.sms;x++)c.add(`sm${x}`);a.forEach(x=>{c.add(x.from),c.add(x.to),c.add("pcie"),c.add("ce0")});let u=Ta(l),p=t.filter(x=>x.tier===2),d=i[2]?.flow??null,g=new Set(p.map(x=>x.flow));return{exec:i,kernel:s,sample:o,sampleIndex:r,transfers:a,archPath:h,hwActive:c,comp:l,process:u,phases:p,flow:d,flows:g}}var ar,sr,sf,_e,$h,pn,Pa,Wh,Xh,qh,zh,D,Na,Ia,Hh,La,rf,be,Da,lr,Ii,Vh,rr,Rn,td,Fa,Ba,za,cf,hf,ii,Ha,jr,ve,ri,bt,rd,rn=ke(()=>{Ra();ar=["execution","hardware","architecture"],sr=[["rep","Rep"],["stacked","Stacked world"],["spine","Execution spine"],["architecture","Architecture"]],sf=24,_e={execution:"#7cc4ff",hardware:"#f5a623",architecture:"#b58cff"},$h=(n,t)=>{let e=un.get(n);for(;e&&e.tier>t;)e=un.get(e.parent);return e?.id},pn=n=>nn.filter(t=>t.tier===n).sort((t,e)=>t.t0-e.t0),Pa=n=>{let t=[],e=null;for(let i of pn(2)){let s=$h(i.comp,n);s!==e&&t.push({t:i.t0,ref:i.id,label:un.get(s)?.name}),e=s}return t};({STOPS:Wh,ROWS:Xh,EVENTS:qh}=Gh()),zh=nn.find(n=>n.tier===5&&n.gpu.sms>=30),D={world:"spine",focus:"execution",tiers:{execution:0,hardware:3,architecture:4},paired:!1,t:zh.t0,sel:zh.id,metric:null,playing:!1,pace:"time",rate:1,bounds:[0,Oe],playEvent:null,dock:{pos:"bottom",tab:"cursor",open:!0},nav:{back:0,fwd:0},session:{mode:"replay",rep:"I02A-L1",run:ls,runB:null,live:null},head:Oe,follow:!0},Na=["session","head","follow","nav","world","focus","tiers","paired","t","sel","metric","playing","pace","rate","bounds","playEvent","dock"],Ia=new Set,Hh={},La=!1,rf=()=>Object.fromEntries(Na.map(n=>[n,JSON.stringify(D[n])])),be=n=>(Ia.add(n),n(D,Object.fromEntries(Na.map(t=>[t,!0]))),()=>Ia.delete(n));Da=(n=D.focus)=>D.tiers[n],lr=(n=D.focus,t=D.tiers[n])=>Pi[n][t],Ii=(n=D.focus,t=D.tiers[n])=>Wh[n][t];Vh=n=>Ce(D.focus,D.tiers[D.focus]+n);rr=0;Rn={back:[],fwd:[]},td=()=>({sel:D.sel,t:D.t,metric:D.metric,tab:D.dock.tab}),Fa=()=>{D.nav={back:Rn.back.length,fwd:Rn.fwd.length}};Ba=()=>nd(Rn.back,Rn.fwd),za=()=>nd(Rn.fwd,Rn.back);cf=8,hf=20;ii=()=>{(D.t<D.bounds[0]||D.t>=D.bounds[1])&&(D.bounds=ni(D.t))},Ha=(n=D.bounds)=>qh.filter(t=>t.t>=n[0]&&t.t<n[1]),jr=0,ve=null;ri=()=>new Set(Zr.find(n=>n.id===D.metric)?.inputs??[]),bt={LADDERS:Pi,ALIGN:ir,EXEC:nn,ARCH:Yr,HW:Sa,TRANSFERS:cs,SAMPLES:as,get END(){return Oe},byId:un,CONTAINERS:Oh,METRICS:Zr,PAYLOADS:kh,PROCESS_COLOR:Uh,processOf:Ta,get REFERENCE_RUN(){return Ca},get ACTIVE_RUN(){return ls},FLOWS:Ea,FLOW_COLOR:Nh,flowsOf:Bh},rd=[["\u2190 \u2192","previous / next stop (phase when the tier has one stop)"],["Shift \u2190 \u2192","stop one tier coarser"],["\u2191 \u2193","fly one tier coarser / finer"],["E H A","focus execution / hardware / architecture"],["1-6","tier n of the focused dimension"],["P","paired / independent tiers"],["W","next world"],["D","dock bottom / right"],["Space","play every event in the bounds, looping"],["T","pace: events / time"],["Alt \u2190 \u2192","previous / next row of the focused tier"],["[ ]","back / forward through selections"]];addEventListener("keydown",n=>{if(n.defaultPrevented||n.ctrlKey||n.metaKey||n.target.closest?.("input, textarea, select, .sh-pan")||n.key===" "&&n.target.closest?.("button, a"))return;let t=n.key;if(n.altKey&&(t==="ArrowLeft"||t==="ArrowRight"))af(t==="ArrowLeft"?-1:1);else if(t==="[")Ba();else if(t==="]")za();else if(t==="ArrowRight")or(1,n.shiftKey);else if(t==="ArrowLeft")or(-1,n.shiftKey);else if(t==="ArrowUp")Vh(-1);else if(t==="ArrowDown")Vh(1);else if("ehaEHA".includes(t)&&t.length===1)ka({e:"execution",h:"hardware",a:"architecture"}[t.toLowerCase()]);else if(t>="1"&&t<="6")Ce(D.focus,Number(t)-1);else if(t==="p"||t==="P")Oa(!D.paired);else if(t==="w"||t==="W")Pn(sr[(sr.findIndex(([e])=>e===D.world)+1)%sr.length][0]);else if(t==="d"||t==="D")fn({pos:D.dock.pos==="bottom"?"right":"bottom"});else if(t===" ")si();else if(t==="t"||t==="T")Va(D.pace==="time"?"events":"time");else return;n.preventDefault()});D.bounds=ni(D.t)});function pf([n,t]){let{EXEC:e,METRICS:i}=t,s=d=>i.find(g=>g.id===d).value/1e3,r=e.filter(d=>d.tier===2),o=(d,g)=>r.filter(x=>x.name.startsWith(d)).map(x=>x[g]),a=d=>(d.at(-1)-d[0])/(d.length-1)/1e3,l=o("sample (greedy)","t1"),h=o("network: SSE frame","t0"),c=o("LLM API enqueue","t0")[0],u=o("network: request","t0")[0],p=n==="queued";return{id:n,rep:od.id,labels:{label:p?"Queued":"Baseline",variant:p?"1 ms extra wait":"Normal queue"},result:{client:{ttft_ms:s("ttft.client"),mean_itl_ms:s("itl.client"),e2e_ms:s("e2e.client")},wire:{ttft_ms:s("ttft.wire"),mean_itl_ms:a(h),done_ms:h.at(-1)/1e3,headers_ms:o("ASGI receives","t1")[0]/1e3},engine:{ttft_ms:s("ttft.engine"),mean_itl_ms:a(l),e2e_ms:(l.at(-1)-c)/1e3,queue_ms:s("queue"),prefill_ms:s("prefill")},segments:[{name:"Request reaches the wire",clocks:"client \u2192 pcap",ms:u/1e3},{name:"Server prepares the prompt",clocks:"pcap \u2192 engine",ms:(c-u)/1e3},{name:"Scheduler wait",clocks:"engine",ms:s("queue")},{name:"Prefill and sample",clocks:"engine",ms:s("ttft.engine")-s("queue")},{name:"First frame sent",clocks:"engine \u2192 pcap",ms:(h[0]-l[0])/1e3},{name:"First text received",clocks:"pcap \u2192 client",ms:s("ttft.client")-s("ttft.wire")}]}}}var od,hs,ad=ke(()=>{Ra();od={id:"I02A-L1",title:"When does the first token arrive?",folder:"Streamed latency",registered:!0,actions:[{id:"stream",group:"Simulate a request",label:"Stream three tokens",description:"Watch the trace fill as the scheduler admits one request and the server streams the answer.",options:[{id:"queue",label:"Queue delay",choices:["Baseline","+1 ms"],default:"Baseline",description:"Extra wait before the first scheduler step."}]}],sections:{Mechanism:"The server can acknowledge a request before the model has started. Follow the first token from the GPU to the network to the client. **Compare** adds a millisecond of queue time to the same request.",Task:"Open a key moment, then use the execution tiers to move from one request to individual GPU kernels. Try **Paired** to move the hardware and software views together.","Why It Matters":`- **Headers arrive early.** A successful HTTP response tells the client that the stream is open. It can still be waiting for text.
- **Each clock sees a different event.** The engine records a sample, the network carries a frame and the client yields text.
- **Generation and delivery overlap.** During decode, work on the next token starts while the previous token travels back to the client.`,Results:"These sample traces draw two decoder layers and three output tokens. TTFT is the time to the first token. ITL is the interval between tokens. The extra queue delay shifts the first token and leaves the gap between later tokens unchanged.","Pass Check":`- Locate the first response headers.
- Compare the first token on all three clocks.
- Find the decode step that overlaps delivery of the previous token.`},moments:{moments:[{id:"headers-early",title:"The server sends the headers",lesson:"Headers arrive early.",note:"The response is open. The scheduler has yet to see the request.",evidence:[{label:"Headers",path:"wire.headers_ms"}]},{id:"prefill",title:"The model processes the prompt",lesson:"Each clock sees a different event.",note:"Inspect the GPU kernels that build the key and value cache for the prompt.",evidence:[{label:"Queue",path:"engine.queue_ms"},{label:"Forward pass",path:"engine.prefill_ms"}]},{id:"first-token",title:"The client gets text",lesson:"Each clock sees a different event.",note:"The first streamed text arrives after the GPU samples a token and the server sends it over the wire.",evidence:[{label:"Client TTFT",path:"client.ttft_ms"}]},{id:"decode",title:"The next token is already underway",lesson:"Generation and delivery overlap.",note:"Look for the green decode pass above the pink return path.",evidence:[{label:"Mean ITL",path:"client.mean_itl_ms"}]},{id:"done",title:"The stream ends",lesson:"Each clock sees a different event.",note:"The client finishes the request after it reads the last text event.",evidence:[{label:"End-to-end",path:"client.e2e_ms"}]}]}};hs={reps:[od],runs:Object.entries(os).map(pf)}});function Li(n){let t=a=>Gt(a).replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>"),e=[],i=!1,s=null,r=()=>{i&&(e.push("</ul>"),i=!1),s&&(e.push(`<table class="md">${s.map((a,l)=>`<tr>${a.map(h=>l?`<td>${t(h)}</td>`:`<th>${t(h)}</th>`).join("")}</tr>`).join("")}</table>`),s=null)},o=null;for(let a of(n??"").split(`
`)){let l=a.trimEnd();if(/^\|/.test(l)){i&&(e.push(`<li>${t(o)}</li>`),o=null,r());let u=l.split("|").slice(1,-1).map(p=>p.trim());if(u.every(p=>/^:?-+:?$/.test(p)))continue;(s??=[]).push(u);continue}s&&r();let h=l.match(/^- (.*)$/);if(h){o!=null&&e.push(`<li>${t(o)}</li>`),i||(e.push("<ul>"),i=!0),o=h[1];continue}if(i&&/^\s{2,}\S/.test(a)){o+=" "+l.trim();continue}o!=null&&(e.push(`<li>${t(o)}</li>`),o=null),r();let c=l.match(/^###\s+(.*)$/);c?e.push(`<h4>${t(c[1])}</h4>`):l.trim()&&e.push(`<p>${t(l)}</p>`)}return o!=null&&e.push(`<li>${t(o)}</li>`),r(),e.join("")}var oi,Fn,ds,ai,Bn,us,hr,li,Gt,ld,Jr=ke(()=>{ad();oi=n=>hs.reps.find(t=>t.id===n),Fn=n=>hs.runs.find(t=>t.id===n),ds=n=>hs.runs.filter(t=>t.rep===n).sort((t,e)=>(e.started??"").localeCompare(t.started??"")),ai=n=>n?.labels?.variant||"Sample replay",Bn=n=>n?.labels?.label||"Sample",us=(n,t)=>t.split(/\.|\[([^\]]+)\]/).filter(Boolean).reduce((e,i)=>Array.isArray(e)&&!/^\d+$/.test(i)?e.find(s=>s.name?.startsWith(i)):e?.[i],n),hr=n=>{let t=n?.segments??[],e=t.findIndex(i=>/First text received/.test(i.name));return e<0?[]:t.slice(0,e+1)},li=n=>n==null||Number.isNaN(+n)?"\u2013":`${(+n).toFixed(3)} ms`,Gt=n=>String(n??"").replace(/[&<>"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[t]);ld=n=>[...(n?.sections?.["Why It Matters"]??"").matchAll(/^- \*\*(.+?)\*\*\s*([\s\S]*?)(?=^- |$(?![\s\S]))/gm)].map(t=>({lead:t[1].trim(),rest:t[2].replace(/\s+/g," ").trim()}))});function Kf({labels:n={}}={}){let t=Wf.map(([s,r,o,a,l,h,c])=>`<g class="bound ${c}  " data-bound="${s}" data-sel="${jf[s]??""}">
    <rect x="${o}" y="${a}" width="${l}" height="${h}" rx="8"/>
    <text x="${o+8}" y="${a+15}">${je(r)}${n[s]?` \xB7 ${je(n[s])}`:""}</text></g>`).join(""),e=Xf.map(([s,r])=>{let[o,a]=io(no[s]),[l,h]=io(no[r]);return`<line class="edge ${qf[s]===r?"drives":""}" data-edge="${s}>${r}" x1="${o}" y1="${a}" x2="${l}" y2="${h}" marker-end="url(#cm-arrow)"/>`}).join(""),i=sl.map(([s,r,o,a,l,h,c])=>`<g class="cbox   " data-box="${s}" data-id="b.${s}"><rect x="${a}" y="${l}" width="${h}" height="${c}" rx="5"/>
      ${Rd[s].map((u,p,d)=>`<rect class="fseg" x="${a+1.5}" y="${l+1.5+p*(c-3)/d.length}" width="4" height="${(c-3)/d.length}" style="fill:${ps[u]};stroke:none"/>`).join("")}
      <rect class="fon" x="${a+1.5}" y="${l+1.5}" width="4" height="${c-3}" style="stroke:none;display:none"/>
      <text class="cl" x="${a+6}" y="${l+14}">${je(r)}</text>
      <text class="co" x="${a+6}" y="${l+26}">${je(o)}</text>
      <text class="cs" x="${a+6}" y="${l+c-4}" data-stat="${s}"></text>
      <title>${je(r)} \xB7 ${je(o)}</title></g>`).join("");return`<svg class="compmap" viewBox="0 0 ${el} ${nl}">
    <defs><marker id="cm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z"/></marker></defs>
    ${t}<g class="edges">${e}</g>${i}<g class="packets"></g></svg>`}function Jf(n,t,e,i,s=320,r=""){let o=no[t],a=no[e];if(!n||!a)return;let l=n.querySelector(".packets");l.querySelectorAll(`[data-flow="${r}"]`).forEach(m=>m.remove());let[h,c]=io(a),[u,p]=o?io(o):[h,c],d=document.createElementNS("http://www.w3.org/2000/svg","g");d.setAttribute("class","packet"),d.dataset.flow=r,d.innerHTML=`<circle r="7"/><text x="10" y="-9"${ps[r]?` style="fill:${ps[r]}"`:""}>${je(i.slice(0,70))}</text>`,l.appendChild(d);let g=performance.now(),x=m=>{let f=Math.min(1,(m-g)/s),w=f<.5?2*f*f:1-(-2*f+2)**2/2;d.setAttribute("transform",`translate(${u+(h-u)*w},${p+(c-p)*w})`),f<1&&d.isConnected?requestAnimationFrame(x):d.remove()};requestAnimationFrame(x)}function tm(n,t,e){let i=Ed[`b.${n}`]??{},s=t?.name??"",r=t?.parent===Qf.id;switch(n){case"transport":return r?`POST ${i.bytes} B JSON`:s;case"eth0":return r?`${i.direction} \xB7 ${i.bytes} B \xB7 ${i.frame}`:s;case"template":return`${i.text.length} characters of templated text`;case"tokenizer":return`${i.prompt_token_ids.length} token IDs ${Ja(i.prompt_token_ids)}`;case"llm_api":return`request_id ${i.request_id} \xB7 max_tokens ${i.sampling.max_tokens}`;case"ipc_req":return`${i.bytes} B pickled`;case"scheduler":return`context ${r?1:0} \xB7 generation ${r?0:1} \xB7 cid ${i.table[0].cid}`;case"forward":return e?e.name:s;case"sampler":return`new_token_ids ${Ja(i.new_token_ids)}`;case"detokenize":return`${Ja(Ed["b.sampler"].new_token_ids)} \u2192 ${JSON.stringify(i.new_text)}`;case"postprocess":return`${i.events.length} SSE event(s)`;case"sdk":return s.startsWith("SDK yields")?`chunk: ${JSON.stringify(i.event.choices[0].delta.content)}`:s;default:return s}}function im(n){return n.state!=="running"?["down",n.state]:n.health==="starting"?["starting","starting"]:n.health==="unhealthy"?["down","unhealthy"]:["up",n.health??"running"]}function sm(n,t){let[e,i]=im(n),s=n.sharesNetnsWith?`uses the network namespace of <b>${eo[n.sharesNetnsWith]?.service??n.sharesNetnsWith}</b>`:"",r=n.gpu?`<div class="gpuheld">GPU ${on.gib(n.gpu.mib)} \xB7 ${n.gpu.program} pid ${n.gpu.pid}</div>`:"",o=t?Ld.filter(l=>l.parent===n.id):[],a=t?`<div class="label" style="margin-top:6px">processes</div>${o.length?o.map(l=>`<div class="row" data-sel="${l.id}" data-proc="${l.id}"><span>${je(l.name)}</span></div>`).join(""):'<div class="dim">not in the scratch data</div>'}`:"";return`<div class="card ${e}" data-id="${n.id}" data-sel="${n.id}" data-project="${n.project}" data-service="${n.service}"
    title="open the components inside this container">
    <div class="title"><i class="dot"></i>${n.service}<span class="state">${i}</span></div>
    <div class="image">${n.image}</div>
    <div class="row"><span data-v="cpu"></span> ${Pd("cpu")}</div>
    <div class="row"><span data-v="mem"></span> ${Id("mem")}</div>
    <div class="row net"${n.sharesNetnsWith?"":` data-v="net" data-nets="${n.networks.join(", ")}"`}>${s}</div>
    ${r}${a}<div class="nowis" data-now="${n.id}"></div>
  </div>`}function rm(n,t,e){let i={};for(let r of t){if(r.sharesNetnsWith)continue;let o=r.networks[0]??"none";(i[o]??=[]).push(r,...t.filter(a=>a.sharesNetnsWith===r.id))}let s=Object.entries(i).map(([r,o])=>{let a=Cd.find(h=>h.tier===2&&h.name===`network ${r}`),l=e&&a?Ld.filter(h=>h.parent===a.id).map(h=>`<div class="row" data-sel="${h.id}" data-proc="${h.id}"><span>${je(h.name)}</span></div>`).join(""):"";return`<div class="network">
      <div class="label"${a?` data-sel="${a.id}"`:""}>network ${r}</div>${l}
      <div class="cards">${o.map(h=>sm(h,e)).join("")}</div>
    </div>`});return`<section class="project"><div class="label">project ${n}</div>${s.join("")}</section>`}function am(){let n=[["memory","vram",!0,!0],["any kernel running","sm",!0,!0],["memory read/write","dram",!0,!0],["power","power",!1,!1],["PCIe","pcie",!1,!0],["clocks","clocks",!1,!1],["temperature","temp",!1,!1]],t=xr.filter(e=>e.gpu).map(e=>`<li>${on.gib(e.gpu.mib)} \xB7 ${e.gpu.program} \xB7 ${e.service}</li>`);return`<section class="gpu" id="gpu" data-sel="gpu"><div class="label">host GPU \xB7 scratch, 0.1 ms samples</div>
    <table>${n.map(([e,i,s,r])=>`<tr><th>${e}</th><td data-g="${i}">\u2013</td><td>${s?Id(i):""}</td><td>${r?Pd(i):""}</td></tr>`).join("")}</table>
    <div class="label">GPU memory held by</div><ul>${t.join("")}</ul></section>`}function lm(n){let t={};for(let e of xr)(t[e.project]??=[]).push(e);return`<div class="infra">
    <div class="projects">${Object.entries(t).map(([e,i])=>rm(e,i,n)).join("")}</div>
    <div class="side">${am()}</div>
    <svg class="links"></svg></div>`}function fs(n,{size:t="lens"}={}){if(!document.getElementById("v1arch-css")){let w=document.createElement("style");w.id="v1arch-css",w.textContent=Gf,document.head.append(w)}let e=null,i=null,s=null,r=w=>{let b=w.target.closest("[data-box], [data-sel]");if(!(!b||!n.contains(b))){if(b.dataset.box){let M=Ka.filter(E=>gr(E)===b.dataset.box),O=M.find(E=>E.t0>D.t+1e-6)??M[0];return fe(O?O.id:`b.${b.dataset.box}`)}b.dataset.sel&&fe(b.dataset.sel)}};n.addEventListener("click",r);function o(){let w=M=>M?`${M.image} \xB7 ${M.state}`:"",b=xr.find(M=>M.gpu)?.gpu.pid;return{client:w(eo["c.client"]),server:w(eo["c.server"]),worker:b?`pid ${b}`:""}}function a(){if(!i?.svg)return;let w=i.svg.parentElement,b=n.querySelector(".swrows"),M=n.querySelector(".flowkey"),O=t==="full"?32:16,E=n.clientWidth-O,R=n.clientHeight-O-(b?b.offsetHeight+12:0)-(M?M.offsetHeight+6:0),I=Math.max(100,Math.min(E,R*el/nl));i.svg.style.width=`${I}px`,i.svg.style.height=`${I*nl/el}px`,w.style.width=`${E}px`}function l(){let w=n.querySelector("svg.links"),b=n.querySelector(".infra"),M=n.querySelector("#gpu");if(!w||!b||!M)return;let O=b.getBoundingClientRect(),E=M.getBoundingClientRect();w.innerHTML=xr.filter(R=>R.gpu).map(R=>{let I=n.querySelector(`.card[data-id="${R.id}"]`);if(!I)return"";let v=I.getBoundingClientRect(),_=v.right-O.left,P=v.top+v.height/2-O.top,U=E.left-O.left,C=E.top+30-O.top;return`<path d="M${_},${P} C${(_+U)/2},${P} ${(_+U)/2},${C} ${U},${C}"/>`}).join("")}function h(){let w=D.tiers.architecture;if(e===w)return!1;e=w;let b,M=`<div class="flowkey">${Hf.map(([E,R])=>`<span><i style="background:${ps[E]}"></i>${je(R)}</span>`).join("")}</div>`;if(w>=4)b=`<div class="mapfit">${Kf({labels:o()})}</div>${M}${w>=5?hm():""}`;else{let E=lm(w===3);if(w>=2)b=E;else{let R=`<section class="host"><div class="label" data-sel="host">${je(mn.get("host").name)}</div>${E}</section>`;b=w===0?`<section class="host"><div class="label" data-sel="fleet">${je(mn.get("fleet").name)}</div>${R}</section>`:R}}n.innerHTML=`<div class="v1arch ${t}">${b}</div>`;let O=E=>[...n.querySelectorAll(E)];return i={tier:w,svg:n.querySelector("svg.compmap"),boxes:new Map(O(".cbox").map(E=>[E.dataset.box,{g:E,stat:E.querySelector("[data-stat]"),fon:E.querySelector(".fon")}])),edges:O(".edge"),cards:O(".card[data-project]").map(E=>({n:E,c:eo[E.dataset.id],now:E.querySelector("[data-now]"),v:R=>E.querySelector(`[data-v="${R}"]`),spark:R=>E.querySelector(`[data-spark="${R}"] polyline`),bar:R=>E.querySelector(`[data-bar="${R}"]`)})),procs:O("[data-proc]"),layers:O("[data-layer]"),gpu:n.querySelector("#gpu"),si:-1},s=null,a(),l(),!0}function c(){let w=Re(),b=D.playing&&D.playEvent?mn.get(D.playEvent):null,M=w.phases.length?w.phases:[b?.tier===2?b:w.exec[2]].filter(Boolean),O=b?.tier===5?b:w.kernel,E=M.map(C=>{let $=Ka.filter(z=>z!==C&&z.t1<=C.t0+1e-6&&z.comp!==C.comp).reduce((z,K)=>!z||K.t1>z.t1||K.t1===z.t1&&K.flow===C.flow?K:z,null);return{p:C,box:gr(C),prev:gr($),flow:C.flow}}),R=new Set(E.map(C=>C.box)),I=new Set(E.map(C=>C.prev).filter(C=>C&&!R.has(C))),v={};for(let C of Ka){if(C.t0>D.t)break;let V=v[gr(C)]??={n:0,ms:0};V.n+=1,V.ms+=(C.t1-C.t0)/1e3}let _=new Set;(O||R.has("sampler"))&&_.add("gpu"),R.has("kv_cache")&&_.add("kvpool");let P=new Set([...ri()].map(C=>gr(mn.get(C))).filter(Boolean)),U=E.map(C=>C.p.comp);return{n:w,si:w.sampleIndex,active:E,on:R,prev:I,kernel:O,stats:v,driven:_,lit:P,comps:U,procs:new Set(U.map(C=>tl(C,3))),cards:new Set(U.map(C=>tl(C,2)))}}function u(w){let b=new Map(w.active.map(E=>[E.box,E.flow]));for(let[E,{g:R,stat:I,fon:v}]of i.boxes){let _=w.stats[E],P=b.get(E);R.classList.toggle("on",w.on.has(E)),R.classList.toggle("prev",w.prev.has(E)),R.classList.toggle("seen",!!_?.n),R.classList.toggle("driven",w.driven.has(E)),R.classList.toggle("lit",w.lit.has(E)),ci(I,Zf(_));let U=P&&Rd[E].length?"":"none";v.style.display!==U&&(v.style.display=U),P&&v.style.fill!==ps[P]&&(v.style.fill=ps[P])}let M=new Set(w.active.flatMap(E=>[`${E.prev}>${E.box}`,`${E.box}>${E.prev}`]));for(let E of i.edges)E.classList.toggle("hot",M.has(E.dataset.edge));let O=w.active.map(E=>E.p.id).join();if(O!==s){let E=s===null?null:new Set(s.split(","));if(E)for(let R of w.active)E.has(R.p.id)||Jf(i.svg,R.prev,R.box,tm(R.box,R.p,w.kernel),D.playing?Math.min(300,900/D.rate):320,R.flow);s=O}}function p(w){let b=w.kernel??il.filter(I=>I.tier===5&&I.t0<=D.t).at(-1),M=w.kernel?"":b?" (last kernel before the cursor)":"",O=b&&mn.get(b.parent),E=O&&mn.get(O.parent),R=[b&&`${E?.name??""} \xB7 ${O.name}${M}`,b&&`${b.launch} at ${b.cpuT} \xB5s (CPU side)${M}`,b&&`${b.name} \xB7 grid ${b.gpu.grid} \xB7 ${b.gpu.sms} of 36 SMs${M}`];i.layers.forEach((I,v)=>ci(I,R[v]??"no kernel yet"))}function d(w){for(let{c:I,now:v}of i.cards){let _=w.comps.filter(P=>tl(P,2)===I.id).map(P=>mn.get(P)?.name);ci(v,_.length?`the request is now at: ${_.join(" + ")}`:"")}for(let I of i.procs)ci(I.lastElementChild,`${mn.get(I.dataset.proc).name}${w.procs.has(I.dataset.proc)?"  \u25C0 at the cursor":""}`);if(w.si===i.si)return;let b=w.si;i.si=b;for(let{c:I,v,spark:_,bar:P}of i.cards){let U=I.cpu[b],C=I.mem[b];ci(v("cpu"),`CPU ${on.pct(U)}`),_("cpu")?.setAttribute("points",Td(Ad(I.cpu,b))),ci(v("mem"),`mem ${on.mib(C)} / ${on.mib(I.memLimit)}`),P("mem")&&(P("mem").style.width=`${Math.min(100,100*C/I.memLimit).toFixed(1)}%`);let V=v("net");V&&ci(V,`\u2193 ${on.rate(I.rx?.[b])} \u2191 ${on.rate(I.tx?.[b])} \xB7 ${V.dataset.nets}`)}let M=i.gpu;if(!M)return;let O=mr[b],E=I=>M.querySelector(`[data-g="${I}"]`),R=(I,v,_,P,U)=>{ci(E(I),v);let C=M.querySelector(`[data-bar="${I}"]`);C&&(C.style.width=`${Math.min(100,100*_).toFixed(1)}%`);let V=M.querySelector(`[data-spark="${I}"] polyline`);V&&P&&V.setAttribute("points",Td(Ad(P,b),U))};R("vram",`${on.gib(O.vramGiB*1024)} / ${on.gib(Qa)}`,O.vramGiB*1024/Qa,mr.map(I=>I.vramGiB*1024),Qa),R("sm",on.pct(100*O.gpuUtil),O.gpuUtil,mr.map(I=>100*I.gpuUtil),100),R("dram",on.pct(100*O.dram),O.dram,mr.map(I=>100*I.dram),100),R("power","\u2013 / \u2013 W",0),R("pcie",`gen ${om.replace("gen ","").replace(" "," ")} \xB7 ${O.pcie?`busy ${on.pct(100*O.pcie)}`:"\u2193 \u2013 \u2191 \u2013"} MB/s`,0,mr.map(I=>I.pcie),1),R("clocks","SM \u2013/\u2013 \xB7 mem \u2013/\u2013 MHz",0),R("temp","\u2013 \xB0C",0)}function g(){let w=c();i.boxes.size&&u(w),i.layers.length&&p(w),i.cards.length&&d(w)}let x=be((w,b)=>{(b.tiers||!i)&&h(),g()}),m=0,f=new ResizeObserver(()=>{cancelAnimationFrame(m),m=requestAnimationFrame(()=>{a(),l()})});return f.observe(n),()=>{x(),f.disconnect(),cancelAnimationFrame(m),n.removeEventListener("click",r),n.replaceChildren()}}var Cd,il,xr,Ed,zf,mr,Hf,ps,Vf,mn,$f,Gf,el,nl,sl,no,Wf,Xf,qf,je,Yf,io,Zf,jf,Rd,Ka,Qf,gr,Ja,em,on,nm,Td,Pd,Id,Ad,eo,Ld,Qa,om,cm,hm,tl,ci,so=ke(()=>{rn();({ARCH:Cd,EXEC:il,CONTAINERS:xr,PAYLOADS:Ed,HW:zf,SAMPLES:mr,FLOWS:Hf,FLOW_COLOR:ps,flowsOf:Vf,byId:mn}=bt),$f=`
.label { color: var(--dim); font-size: 11px; text-transform: uppercase; margin-bottom: 6px; }
.infra { position: relative; display: grid; grid-template-columns: 1fr 560px; gap: 48px; }
.links { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.links path { fill: none; stroke: var(--accent); stroke-width: 2; stroke-dasharray: 6 4; }
.host, .project, .network, .gpu, .events { border: 1px solid var(--line); border-radius: 6px; padding: 10px; margin-bottom: 12px; }
.network { border-style: dashed; }
.cards { display: flex; flex-wrap: wrap; gap: 10px; }
.card { width: 270px; background: var(--panel); border: 1px solid var(--line); border-left: 4px solid var(--dim); border-radius: 4px; padding: 8px; }
.card.up { border-left-color: var(--up); } .card.starting { border-left-color: var(--starting); } .card.down { border-left-color: var(--down); }
.title { font-weight: bold; display: flex; gap: 6px; align-items: center; }
.state { margin-left: auto; font-weight: normal; color: var(--dim); }
.dot { width: 8px; height: 8px; border-radius: 50%; background: var(--dim); }
.up .dot { background: var(--up); } .starting .dot { background: var(--starting); } .down .dot { background: var(--down); }
.image, .port { color: var(--dim); font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row { display: flex; align-items: center; gap: 6px; margin-top: 4px; }
.gpuheld { margin-top: 6px; color: var(--accent); }
.spark { width: 120px; height: 24px; } .spark polyline { fill: none; stroke: var(--accent); stroke-width: 1.5; }
.bar { display: inline-block; width: 80px; height: 6px; background: var(--line); border-radius: 3px; overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--accent); }
.gpu table { border-collapse: collapse; width: 100%; } .gpu th { white-space: nowrap; text-align: left; color: var(--dim); font-weight: normal; padding: 3px 6px 3px 0; }
.gpu ul, .events ul { margin: 0; padding-left: 16px; }
.gpu td { white-space: nowrap; padding-right: 8px; }
.dim { color: var(--dim); }
.infra .card[data-service] { cursor: pointer; } .infra .card[data-service]:hover { border-color: var(--accent); }
.compmap { width: 100%; height: auto; max-height: 72vh; background: var(--panel); border: 1px solid var(--line); border-radius: 6px; }
.compmap .bound rect { fill: none; stroke: var(--dim); stroke-width: 1.5; }
.compmap .bound.container rect { stroke: #8a90a0; stroke-width: 2; fill: rgba(88,166,255,0.03); }
.compmap .bound.process rect { stroke-dasharray: 6 4; } .compmap .bound.ipc rect { stroke-dasharray: 2 4; }
.compmap .bound.network rect { stroke-dasharray: 8 4; stroke: #39c5cf; } .compmap .bound.gpu rect { stroke: #3fb950; }
.compmap .bound text { fill: var(--dim); font-size: 11px; }
.compmap .bound.focus rect { stroke: var(--accent); stroke-width: 3; } .compmap .bound.dimmed { opacity: 0.45; }
.compmap .edge { stroke: #3a4150; stroke-width: 1.5; } .compmap .edge.hot { stroke: #e3b341; stroke-width: 3; }
.compmap marker path { fill: #3a4150; }
.compmap .cbox { cursor: pointer; } .compmap .cbox rect { fill: #10141b; stroke: var(--line); }
.compmap .cbox.seen rect { stroke: #2d5a8a; } .compmap .cbox.on rect { stroke: #e3b341; stroke-width: 3; fill: #2a2412; }
.compmap .cbox.prev rect { stroke: var(--dim); stroke-dasharray: 4 3; }
.compmap .cbox text { pointer-events: none; } .compmap .cl { fill: var(--text); font-size: 11.5px; font-weight: bold; }
.compmap .co { fill: var(--dim); font-size: 9.5px; } .compmap .cs { fill: #58a6ff; font-size: 9.5px; }
.compmap .packet circle { fill: #e3b341; stroke: #fff; stroke-width: 1.5; }
.compmap .packet text { fill: #ffd479; font-size: 11px; paint-order: stroke; stroke: #0f1115; stroke-width: 3px; }
.nowis { margin: 6px 0; color: #ffd479; }
.compmap .cbox.driven rect { stroke: #3fb950; stroke-width: 3; fill: #13261a; }
.compmap .edge.drives { stroke-dasharray: 3 3; }
.compmap .cbox.lit rect { stroke: #f778ba; stroke-width: 3; }
`,Gf=`.v1arch { height: 100%; overflow: auto; padding: 16px; font: 13px/1.4 ui-monospace, monospace; color: var(--text); container-type: inline-size; }
.v1arch.lens { padding: 8px; }
.v1arch .mapfit { display: flex; justify-content: center; align-items: flex-start; }
.v1arch .mapfit .compmap { max-height: none; }
.v1arch .swrows { margin-top: 12px; }
.v1arch [data-sel] { cursor: pointer; }
.v1arch .flowkey { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 16px; margin-top: 6px; color: var(--dim); font-size: 11px; }
.v1arch .flowkey i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
${$f.trim().split(`
`).map(n=>n.replace(/(^|\} )([^{}]+)\{/g,(t,e,i)=>`${e}${i.split(",").map(s=>`.v1arch ${s.trim()}`).join(", ")} {`)).join(`
`)}
@container (max-width: 900px) { .v1arch .infra { grid-template-columns: 1fr; } .v1arch .links { display: none; } }`,el=1400,nl=700,sl=[["locust","Locust user","locust \xB7 gevent",30,70,230,46],["send_one","send_one","scripts/chat_client.py",30,132,230,46],["sdk","OpenAI SDK","openai \xB7 chat.completions stream",30,194,230,46],["transport","HTTP transport","httpx2 HTTPTransport + ObservedTransport",30,256,230,46],["eth0","bridge \u2192 eth0","veth pair \xB7 tcpdump",300,256,150,46],["asgi","ASGI server","uvicorn + ServerArrivalTimeMiddleware",500,76,390,40],["validate","request validation","FastAPI + pydantic",500,134,180,40],["parse","message parsing","TensorRT-LLM serve",500,184,180,40],["template","chat template","HF tokenizer Jinja template",500,234,180,40],["tokenizer","tokenizer","HF fast tokenizer encode",500,284,180,40],["llm_api","LLM API handoff","GenerationExecutor.generate_async",500,334,180,40],["proxy","executor proxy","GenerationExecutorProxy.submit",500,384,180,40],["postprocess","SSE post-processor","chat_stream_post_processor",710,284,180,40],["detokenize","detokenizer","HF decode_incrementally",710,334,180,40],["ipc_req","ZMQ request socket","pyzmq \xB7 pickle",540,460,150,40],["ipc_rsp","ZMQ result socket","pyzmq \xB7 pickle",720,460,150,40],["worker","worker submit","BaseWorker \u2192 LlmRequest",500,540,150,40],["fetch","request queue","ExecutorRequestQueue",670,540,150,40],["scheduler","scheduler","capacity + micro-batch (C++)",840,540,150,40],["kv_cache","KV cache manager","KVCacheManager (C++ blocks)",840,594,150,40],["forward","model forward","PyTorchModelEngine \xB7 CUDA graphs",1010,540,150,40],["sampler","sampler","TorchSampler",1010,594,150,40],["update","token update","PyExecutor._update_requests",1010,648,150,40],["responses","responses","PyExecutor._enqueue_responses",840,648,150,40],["gpu","GPU kernels","RTX 5060 Ti \xB7 CUDA",1220,548,160,40],["kvpool","KV pool (VRAM)","blocks of 32 tokens",1220,602,160,40]],no=Object.fromEntries(sl.map(([n,t,e,i,s,r,o])=>[n,{id:n,label:t,owner:e,x:i,y:s,w:r,h:o}])),Wf=[["client","client container",14,30,262,290,"container"],["network","network ie-i02a-l1_default",284,226,182,96,"network"],["server","server container",482,30,718,668,"container"],["http","trtllm-serve process: HTTP, LLM API, proxy",492,52,410,380,"process"],["zmq","ZMQ over local TCP (between processes)",524,440,362,70,"ipc"],["worker","executor worker process (MPI-spawned): PyExecutor loop",492,518,700,176,"process"],["host","host GPU",1208,520,184,140,"gpu"]],Xf=[["locust","send_one"],["send_one","sdk"],["sdk","transport"],["transport","eth0"],["eth0","asgi"],["asgi","validate"],["validate","parse"],["parse","template"],["template","tokenizer"],["tokenizer","llm_api"],["llm_api","proxy"],["proxy","ipc_req"],["ipc_req","worker"],["worker","fetch"],["fetch","scheduler"],["scheduler","kv_cache"],["kv_cache","kvpool"],["kv_cache","forward"],["forward","gpu"],["forward","sampler"],["sampler","update"],["update","responses"],["responses","ipc_rsp"],["ipc_rsp","detokenize"],["detokenize","postprocess"],["postprocess","asgi"]],qf={forward:"gpu",sampler:"gpu",kv_cache:"kvpool"},je=n=>String(n??"").replace(/[&<>"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[t]),Yf=(n,t=2)=>n==null?"\u2013":`${Number(n).toFixed(t)}`,io=n=>[n.x+n.w/2,n.y+n.h/2],Zf=n=>n?.n?n.ms>0?`${n.n}\xD7 \xB7 ${Yf(n.ms,3)} ms in all`:`${n.n}\xD7 (instants)`:"",jf={client:"c.client",network:"c.net",server:"c.server",http:"p.http",worker:"p.worker",host:"gpu"},Rd=Object.fromEntries(sl.map(([n])=>[n,Vf(`b.${n}`)]));Ka=il.filter(n=>n.tier===2).sort((n,t)=>n.t0-t.t0),Qf=il.find(n=>n.tier===0),gr=n=>n?.comp?.slice(2)??null,Ja=n=>n?`[${n.slice(0,6).join(", ")}${n.length>6?", \u2026":""}]`:"";em=1024*1024,on={pct:n=>n==null?"\u2013":`${n.toFixed(0)} %`,mib:n=>`${(n/em).toFixed(0)} MiB`,gib:n=>`${(n/1024).toFixed(2)} GiB`,rate:n=>n==null?"\u2013":n<1024?`${n.toFixed(0)} B/s`:`${(n/1024).toFixed(1)} KiB/s`},nm=120,Td=(n=[],t)=>n.map((e,i)=>`${i},${30-30*(e??0)/(t||Math.max(...n,1))}`).join(" "),Pd=n=>`<svg class="spark" viewBox="0 0 120 30" preserveAspectRatio="none" data-spark="${n}"><polyline points=""/></svg>`,Id=n=>`<span class="bar"><span data-bar="${n}" style="width:0%"></span></span>`,Ad=(n,t)=>n.slice(Math.max(0,t+1-nm),t+1);eo=Object.fromEntries(xr.map(n=>[n.id,n])),Ld=Cd.filter(n=>n.tier===3);Qa=16*1024,om=zf.find(n=>n.id==="pcie").name.replace("PCIe ","");cm=[["sw.toolkit","builds the op and calls the runtime"],["sw.runtime","queues the launch on a CUDA stream"],["sw.device","runs on the SMs"]],hm=()=>`<div class="swrows"><div class="label">software layer \xB7 under model forward</div><div class="cards">${cm.map(([n,t])=>`<div class="card up" data-sel="${n}" data-id="${n}"><div class="title"><i class="dot"></i>${je(mn.get(n).name)}</div>
    <div class="image">${t}</div><div class="nowis" data-layer="${n}"></div></div>`).join("")}</div></div>`,tl=(n,t)=>{let e=mn.get(n);for(;e&&e.tier>t;)e=mn.get(e.parent);return e?.tier===t?e.id:null},ci=(n,t)=>{n&&n.textContent!==t&&(n.textContent=t)}});var Ud={};qr(Ud,{mount:()=>pm});function pm(n){let t=document.createElement("div");t.className="rw",t.innerHTML=`<style>${um}</style><div class="in"></div>`,n.append(t);let e=t.querySelector(".in");t.addEventListener("click",l=>{let h=l.target.closest("[data-go]");if(!h)return;let c=dm[h.dataset.go],u=c&&bt.EXEC.find(p=>p.tier===2&&c.test(p.name));u&&(D.playing&&si(),fe(u.id),Ce("execution",2),fn({tab:"selected",open:!0}),Pn("spine"))});function i(l,h){let c=l?.result,u=h?.result;return!c&&!u?D.session.live?'<p class="none">Results arrive when the run finishes and latency.json is written.</p>':'<p class="none">Results not computed for this run (no latency.json in its folder).</p>':h?`<table class="res"><tr><th></th><th>A</th><th>B</th><th>B \u2212 A</th><th>%</th></tr>${Dd.flatMap(([d,g])=>rl.map(([x,m])=>{let f=us(c,g[x]),w=us(u,g[x]),b=f!=null&&w!=null?w-f:null;return`<tr><td>${d} <span style="color:${m}">${x}</span></td><td>${li(f)}</td><td>${li(w)}</td>
        <td class="${b>0?"up":b<0?"down":""}">${b==null?"\u2013":`${b>0?"+":""}${b.toFixed(3)}`}</td>
        <td class="${b>0?"up":b<0?"down":""}">${b==null||!f?"\u2013":`${b>0?"+":""}${(100*b/f).toFixed(1)}%`}</td></tr>`})).join("")}</table>`:`<table class="res"><tr><th></th>${rl.map(([d,g])=>`<th style="color:${g}">${d}</th>`).join("")}</tr>
      ${Dd.map(([d,g])=>`<tr><td>${d}</td>${rl.map(([x])=>`<td>${li(us(c,g[x]))}</td>`).join("")}</tr>`).join("")}</table>`}function s(l,h,c){let u=hr(l?.result);if(!u.length)return"";let p=u.reduce((g,x)=>g+x.ms,0),d=g=>100*g/h;return`${c?`<div class="muted" style="font-size:12.5px">${c}</div>`:""}
      <div class="seg" style="width:${d(p).toFixed(2)}%">${u.map(g=>`<div title="${Gt(g.name)} \xB7 ${g.ms.toFixed(3)} ms \xB7 ${Gt(g.clocks)}"
        style="flex:${g.ms};background:${Nd[g.clocks]??"#8a90a0"}">${g.ms>p*.12?`${g.ms.toFixed(1)} ms`:""}</div>`).join("")}</div>`}let r=(l,h)=>{let c=hr(l?.result);return c.length?`${h?`<div class="muted" style="font-size:12.5px;margin-top:8px">${h}</div>`:""}<div class="segl">${c.map(u=>`<i style="background:${Nd[u.clocks]??"#8a90a0"}"></i><span>${Gt(u.name)} <span class="muted">(${Gt(u.clocks)})</span></span><span>${u.ms.toFixed(3)} ms</span>`).join("")}</div>`:""};function o(l){let h=l.session,c=oi(h.rep),u=Fn(h.run),p=h.mode==="compare"?Fn(h.runB):null;if(!c){e.innerHTML='<p class="none">No rep loaded. Use Load in the header.</p>';return}let d=c.moments?.moments??[],g=ld(c),x=u?.result,m=(E,R)=>E?`<span class="chip ${R?"cmp":""}">${R?R+" \xB7 ":""}${Bn(E)} \xB7 ${Gt(ai(E))}</span>`:"",f=h.mode==="live"||h.live?`<span class="chip live">${h.mode==="live"?"\u25CF live":"live run, complete"} \xB7 ${Gt(h.live?.action?.label??"")} \xB7 offline simulation</span>`:"",w=`<div class="top"><h2>${Gt(c.title)}</h2><span class="id">${Gt(c.id)} \xB7 ${Gt(c.folder)}</span>
      ${h.mode==="compare"?m(u,"A")+m(p,"B"):m(u)}${f}
      ${c.registered?"":'<span class="chip">not registered with the runner (no rep.toml): replay only</span>'}</div>`,b=d.length?d.map((E,R)=>`<div class="mom"><span class="n">${R+1}</span>
        <div><div class="t">${Gt(E.title)}</div><div class="ls">${Gt(E.lesson)}</div></div>
        <button class="go" data-go="${Gt(E.id)}" title="Show this phase in the execution spine">show me \u25B8</button>
        <div class="nt">${Gt(E.note)}</div>
        <div class="ev">${(E.evidence??[]).map(I=>`<span>${Gt(I.label)} <b>${li(us(x,I.path))}</b>${p?` <span class="b">B ${li(us(p.result,I.path))}</span>`:""}</span>`).join("")}</div></div>`).join(""):'<p class="none">No key moments in this sample.</p>',M=g.length?g.map(E=>{let R=d.filter(I=>I.lesson.replace(/[`.]/g,"")===E.lead.replace(/[`.]/g,"")).length;return`<div class="lesson"><b>${Li(E.lead).replace(/^<p>|<\/p>$/g,"")}</b>${R?`<span class="cnt">${R} moment${R>1?"s":""}</span>`:""}<div class="muted">${Li(E.rest).replace(/^<p>|<\/p>$/g,"")}</div></div>`}).join("")+(c.moments?.setup_lessons??[]).map(E=>`<div class="lesson"><span class="muted">no replay moment: about the setup \xB7</span> ${Gt(E.note)}</div>`).join(""):'<p class="none">This README has no "Why It Matters" section.</p>',O=Math.max(...[u,p].map(E=>hr(E?.result).reduce((R,I)=>R+I.ms,0)),1);e.innerHTML=`${w}
      <div class="col">
        <section><h2>What to look for</h2><div class="lead">${Li(c.sections.Mechanism)||'<p class="none">No Mechanism section.</p>'}</div></section>
        <section><h2>Jump to a phase in the replay</h2>${b}</section>
        <section><h2>Why it matters</h2>${M}</section>
        <section><details><summary>Try it</summary>${Li(c.sections.Task)}</details></section>
      </div>
      <div class="col">
        <section><h2>Results ${p?"\xB7 A against B":""}</h2>${i(u,p)}</section>
        ${x||p?.result?`<section><h2>Where client TTFT goes \xB7 ${[u,p].filter(E=>E?.result).map((E,R,I)=>`${I.length>1?E===u?"A ":"B ":""}${hr(E.result).length}`).join(" \xB7 ")} segments, 3 clocks</h2>${s(u,O,p?"A":"")}${p?s(p,O,"B"):""}${r(u,p?"A":"")}${p?r(p,"B"):""}</section>`:""}
        <section><details open><summary>How to read these times</summary>${Li(c.sections.Results)||'<p class="none">No Results section.</p>'}</details></section>
        <section><details><summary>Pass checks</summary>${Li(c.sections["Pass Check"])}</details></section>
      </div>`}let a=be((l,h)=>{h.session&&o(l)});return()=>{a(),t.remove()}}var dm,rl,Dd,Nd,um,kd=ke(()=>{rn();Jr();dm={"headers-early":/^ASGI receives/,"first-read-role":/^HTTP transport: body read/,prefill:/^model forward \(prefill\)/,"first-token":/^SDK yields the token/,decode:/^model forward \(decode\)/,done:/^send_one: protocol complete/},rl=[["client","#7cc4ff"],["wire","#58d68d"],["engine","#f5a623"]],Dd=[["TTFT",{client:"client.ttft_ms",wire:"wire.ttft_ms",engine:"engine.ttft_ms"}],["Mean ITL",{client:"client.mean_itl_ms",wire:"wire.mean_itl_ms",engine:"engine.mean_itl_ms"}],["End-to-end",{client:"client.e2e_ms",wire:"wire.done_ms",engine:"engine.e2e_ms"}]],Nd={"client \u2192 pcap":"#7cc4ff","pcap \u2192 engine":"#58d68d",engine:"#f5a623","engine \u2192 pcap":"#58d68d","pcap \u2192 client":"#7cc4ff"},um=`
.rw { position:absolute; inset:0; overflow:auto; background:#070a10; color:#dbe4f0; font:14px/1.45 system-ui, sans-serif; }
.rw .in { max-width:1700px; margin:0 auto; padding:18px 22px 40px; display:grid; grid-template-columns:minmax(0,1.15fr) minmax(0,1fr); gap:18px 28px; }
.rw .top { grid-column:1 / -1; display:flex; align-items:baseline; gap:14px; flex-wrap:wrap; border-bottom:1px solid #263041; padding-bottom:10px; }
.rw .top h2 { margin:0; font-size:22px; text-transform:none; color:#e3edfe; letter-spacing:0; } .rw .top .id { color:#7d8ba0; font-size:15px; }
.rw .chip { font-size:12px; padding:2px 8px; border-radius:10px; border:1px solid #3a475c; color:#cfd8e6; white-space:nowrap; }
.rw .chip.live { border-color:#f85149; color:#ff7b72; } .rw .chip.ok { border-color:#2f6b55; color:#58d68d; } .rw .chip.cmp { border-color:#b58cff; color:#d2b8ff; }
.rw h2 { margin:0 0 8px; font-size:13px; text-transform:uppercase; letter-spacing:.6px; color:#8fa3bd; }
.rw section { background:#0d121b; border:1px solid #1d2635; border-radius:8px; padding:12px 14px; min-width:0; }
.rw .lead { font-size:16px; line-height:1.5; } .rw .lead p { margin:0 0 6px; }
.rw .muted { color:#7d8ba0; } .rw code { font:12.5px ui-monospace, monospace; color:#cfe3ff; }
.rw .mom { display:grid; grid-template-columns:28px 1fr auto; gap:4px 10px; padding:10px 0; border-top:1px solid #1d2635; }
.rw .mom:first-of-type { border-top:0; }
.rw .mom .n { width:24px; height:24px; border-radius:12px; background:#1b2a40; color:#7cc4ff; display:grid; place-items:center; font-weight:700; font-size:13px; }
.rw .mom .t { font-weight:700; font-size:15px; } .rw .mom .ls { color:#c39bff; font-size:12.5px; }
.rw .mom .nt { grid-column:2 / 4; color:#aab6c8; font-size:13.5px; }
.rw .mom .ev { grid-column:2 / 4; display:flex; flex-wrap:wrap; gap:6px 18px; font:12.5px ui-monospace, monospace; }
.rw .mom .ev b { color:#fff; font-weight:600; } .rw .mom .ev .b { color:#d2b8ff; }
.rw button.go { background:#1b2a40; color:#cfe3ff; border:1px solid #2e4a6e; border-radius:6px; padding:4px 10px; font:inherit; font-size:13px; cursor:pointer; white-space:nowrap; align-self:start; }
.rw button.go:hover { background:#25406a; }
.rw table.res { border-collapse:collapse; width:100%; font:13px ui-monospace, monospace; }
.rw table.res th, .rw table.res td { padding:5px 8px; text-align:right; border-bottom:1px solid #1d2635; white-space:nowrap; }
.rw table.res th:first-child, .rw table.res td:first-child { text-align:left; } .rw table.res th { color:#8fa3bd; font-weight:600; }
.rw .up { color:#ff7b72; } .rw .down { color:#58d68d; }
.rw .seg { display:flex; height:30px; border-radius:5px; overflow:hidden; margin:6px 0 2px; }
.rw .seg div { min-width:2px; border-right:1px solid #070a10; color:#061018; font:11px ui-monospace, monospace; display:flex; align-items:center; justify-content:center; overflow:hidden; white-space:nowrap; }
.rw .segl { display:grid; grid-template-columns:12px 1fr auto; gap:2px 8px; font:12px ui-monospace, monospace; margin-top:6px; }
.rw .segl i { width:10px; height:10px; border-radius:2px; margin-top:3px; }
.rw .lesson { padding:6px 0; border-top:1px solid #1d2635; } .rw .lesson:first-child { border-top:0; }
.rw .lesson b { color:#fff; } .rw .lesson .cnt { color:#7cc4ff; font-size:12.5px; margin-left:6px; }
.rw table.md { border-collapse:collapse; font-size:12.5px; margin:6px 0; } .rw table.md td, .rw table.md th { border:1px solid #1d2635; padding:3px 6px; text-align:left; vertical-align:top; }
.rw ul { margin:4px 0; padding-left:20px; } .rw li { margin:3px 0; } .rw h4 { margin:12px 0 4px; font-size:14px; color:#cfe3ff; }
.rw details summary { cursor:pointer; color:#8fa3bd; font-size:13px; text-transform:uppercase; letter-spacing:.6px; }
.rw .col { display:flex; flex-direction:column; gap:18px; min-width:0; }
.rw .none { color:#7d8ba0; font-style:italic; }
`});function Ys(){let n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Ne[n&255]+Ne[n>>8&255]+Ne[n>>16&255]+Ne[n>>24&255]+"-"+Ne[t&255]+Ne[t>>8&255]+"-"+Ne[t>>16&15|64]+Ne[t>>24&255]+"-"+Ne[e&63|128]+Ne[e>>8&255]+"-"+Ne[e>>16&255]+Ne[e>>24&255]+Ne[i&255]+Ne[i>>8&255]+Ne[i>>16&255]+Ne[i>>24&255]).toLowerCase()}function Ie(n,t,e){return Math.max(t,Math.min(e,n))}function fh(n,t){return(n%t+t)%t}function eg(n,t,e,i,s){return i+(n-t)*(s-i)/(e-t)}function ng(n,t,e){return n!==t?(e-n)/(t-n):0}function Er(n,t,e){return(1-e)*n+e*t}function ig(n,t,e,i){return Er(n,t,1-Math.exp(-e*i))}function sg(n,t=1){return t-Math.abs(fh(n,t*2)-t)}function rg(n,t,e){return n<=t?0:n>=e?1:(n=(n-t)/(e-t),n*n*(3-2*n))}function og(n,t,e){return n<=t?0:n>=e?1:(n=(n-t)/(e-t),n*n*n*(n*(n*6-15)+10))}function ag(n,t){return n+Math.floor(Math.random()*(t-n+1))}function lg(n,t){return n+Math.random()*(t-n)}function cg(n){return n*(.5-Math.random())}function hg(n){n!==void 0&&(qd=n);let t=qd+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function dg(n){return n*Ds}function ug(n){return n*Pr}function pg(n){return(n&n-1)===0&&n!==0}function fg(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))}function mg(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))}function gg(n,t,e,i,s){let r=Math.cos,o=Math.sin,a=r(e/2),l=o(e/2),h=r((t+i)/2),c=o((t+i)/2),u=r((t-i)/2),p=o((t-i)/2),d=r((i-t)/2),g=o((i-t)/2);switch(s){case"XYX":n.set(a*c,l*u,l*p,a*h);break;case"YZY":n.set(l*p,a*c,l*u,a*h);break;case"ZXZ":n.set(l*u,l*p,a*c,a*h);break;case"XZX":n.set(a*c,l*g,l*d,a*h);break;case"YXY":n.set(l*d,a*c,l*g,a*h);break;case"ZYZ":n.set(l*g,l*d,a*c,a*h);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function Rs(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("Invalid component type.")}}function Be(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return Math.round(n*4294967295);case Uint16Array:return Math.round(n*65535);case Uint8Array:return Math.round(n*255);case Int32Array:return Math.round(n*2147483647);case Int16Array:return Math.round(n*32767);case Int8Array:return Math.round(n*127);default:throw new Error("Invalid component type.")}}function hp(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function Ho(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function xg(){let n=Ho("canvas");return n.style.display="block",n}function wr(n){n in Yd||(Yd[n]=!0,console.warn(n))}function _g(n,t,e){return new Promise(function(i,s){function r(){switch(n.clientWaitSync(t,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:s();break;case n.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:i()}}setTimeout(r,e)})}function vg(n){let t=n.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function yg(n){let t=n.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}function Zn(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function Ns(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}function cl(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?Tc.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}function dl(n,t,e,i,s){for(let r=0,o=n.length-3;r<=o;r+=3){Oi.fromArray(n,r);let a=s.x*Math.abs(Oi.x)+s.y*Math.abs(Oi.y)+s.z*Math.abs(Oi.z),l=t.dot(Oi),h=e.dot(Oi),c=i.dot(Oi);if(Math.max(-Math.max(l,h,c),Math.min(l,h,c))>a)return!1}return!0}function Sl(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}function Lg(n,t,e,i,s,r,o,a){let l;if(t.side===Xe?l=i.intersectTriangle(o,r,s,!0,a):l=i.intersectTriangle(s,r,o,t.side===yi,a),l===null)return null;bo.copy(a),bo.applyMatrix4(n.matrixWorld);let h=e.ray.origin.distanceTo(bo);return h<e.near||h>e.far?null:{distance:h,point:bo.clone(),object:n}}function Mo(n,t,e,i,s,r,o,a,l,h){n.getVertexPosition(a,xo),n.getVertexPosition(l,_o),n.getVertexPosition(h,vo);let c=Lg(n,t,e,i,xo,_o,vo,du);if(c){let u=new F;xi.getBarycoord(du,xo,_o,vo,u),s&&(c.uv=xi.getInterpolatedAttribute(s,a,l,h,u,new Nt)),r&&(c.uv1=xi.getInterpolatedAttribute(r,a,l,h,u,new Nt)),o&&(c.normal=xi.getInterpolatedAttribute(o,a,l,h,u,new F),c.normal.dot(i.direction)>0&&c.normal.multiplyScalar(-1));let p={a,b:l,c:h,normal:new F,materialIndex:0};xi.getNormal(xo,_o,vo,p.normal),c.face=p,c.barycoord=u}return c}function Vs(n){let t={};for(let e in n){t[e]={};for(let i in n[e]){let s=n[e][i];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=s.clone():Array.isArray(s)?t[e][i]=s.slice():t[e][i]=s}}return t}function ze(n){let t={};for(let e=0;e<n.length;e++){let i=Vs(n[e]);for(let s in i)t[s]=i[s]}return t}function Dg(n){let t=[];for(let e=0;e<n.length;e++)t.push(n[e].clone());return t}function up(n){let t=n.getRenderTarget();return t===null?n.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:ie.workingColorSpace}function pp(){let n=null,t=!1,e=null,i=null;function s(r,o){e(r,o),i=n.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(i=n.requestAnimationFrame(s),t=!0)},stop:function(){n.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){n=r}}}function Bg(n){let t=new WeakMap;function e(a,l){let h=a.array,c=a.usage,u=h.byteLength,p=n.createBuffer();n.bindBuffer(l,p),n.bufferData(l,h,c),a.onUploadCallback();let d;if(h instanceof Float32Array)d=n.FLOAT;else if(h instanceof Uint16Array)a.isFloat16BufferAttribute?d=n.HALF_FLOAT:d=n.UNSIGNED_SHORT;else if(h instanceof Int16Array)d=n.SHORT;else if(h instanceof Uint32Array)d=n.UNSIGNED_INT;else if(h instanceof Int32Array)d=n.INT;else if(h instanceof Int8Array)d=n.BYTE;else if(h instanceof Uint8Array)d=n.UNSIGNED_BYTE;else if(h instanceof Uint8ClampedArray)d=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+h);return{buffer:p,type:d,bytesPerElement:h.BYTES_PER_ELEMENT,version:a.version,size:u}}function i(a,l,h){let c=l.array,u=l.updateRanges;if(n.bindBuffer(h,a),u.length===0)n.bufferSubData(h,0,c);else{u.sort((d,g)=>d.start-g.start);let p=0;for(let d=1;d<u.length;d++){let g=u[p],x=u[d];x.start<=g.start+g.count+1?g.count=Math.max(g.count,x.start+x.count-g.start):(++p,u[p]=x)}u.length=p+1;for(let d=0,g=u.length;d<g;d++){let x=u[d];n.bufferSubData(h,x.start*c.BYTES_PER_ELEMENT,c,x.start,x.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let l=t.get(a);l&&(n.deleteBuffer(l.buffer),t.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let c=t.get(a);(!c||c.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let h=t.get(a);if(h===void 0)t.set(a,e(a,l));else if(h.version<a.version){if(h.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(h.buffer,a,l),h.version=a.version}}return{get:s,remove:r,update:o}}function y_(n,t,e,i,s,r,o){let a=new Xt(0),l=r===!0?0:1,h,c,u=null,p=0,d=null;function g(w){let b=w.isScene===!0?w.background:null;return b&&b.isTexture&&(b=(w.backgroundBlurriness>0?e:t).get(b)),b}function x(w){let b=!1,M=g(w);M===null?f(a,l):M&&M.isColor&&(f(M,1),b=!0);let O=n.xr.getEnvironmentBlendMode();O==="additive"?i.buffers.color.setClear(0,0,0,1,o):O==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,o),(n.autoClear||b)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function m(w,b){let M=g(b);M&&(M.isCubeTexture||M.mapping===da)?(c===void 0&&(c=new xe(new cn(1,1,1),new Nn({name:"BackgroundCubeMaterial",uniforms:Vs(In.backgroundCube.uniforms),vertexShader:In.backgroundCube.vertexShader,fragmentShader:In.backgroundCube.fragmentShader,side:Xe,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(O,E,R){this.matrixWorld.copyPosition(R.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(c)),zi.copy(b.backgroundRotation),zi.x*=-1,zi.y*=-1,zi.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(zi.y*=-1,zi.z*=-1),c.material.uniforms.envMap.value=M,c.material.uniforms.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,c.material.uniforms.backgroundBlurriness.value=b.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(v_.makeRotationFromEuler(zi)),c.material.toneMapped=ie.getTransfer(M.colorSpace)!==ae,(u!==M||p!==M.version||d!==n.toneMapping)&&(c.material.needsUpdate=!0,u=M,p=M.version,d=n.toneMapping),c.layers.enableAll(),w.unshift(c,c.geometry,c.material,0,0,null)):M&&M.isTexture&&(h===void 0&&(h=new xe(new qo(2,2),new Nn({name:"BackgroundMaterial",uniforms:Vs(In.background.uniforms),vertexShader:In.background.vertexShader,fragmentShader:In.background.fragmentShader,side:yi,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),Object.defineProperty(h.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(h)),h.material.uniforms.t2D.value=M,h.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,h.material.toneMapped=ie.getTransfer(M.colorSpace)!==ae,M.matrixAutoUpdate===!0&&M.updateMatrix(),h.material.uniforms.uvTransform.value.copy(M.matrix),(u!==M||p!==M.version||d!==n.toneMapping)&&(h.material.needsUpdate=!0,u=M,p=M.version,d=n.toneMapping),h.layers.enableAll(),w.unshift(h,h.geometry,h.material,0,0,null))}function f(w,b){w.getRGB(So,up(n)),i.buffers.color.setClear(So.r,So.g,So.b,b,o)}return{getClearColor:function(){return a},setClearColor:function(w,b=1){a.set(w),l=b,f(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(w){l=w,f(a,l)},render:x,addToRenderList:m}}function b_(n,t){let e=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},s=p(null),r=s,o=!1;function a(_,P,U,C,V){let $=!1,z=u(C,U,P);r!==z&&(r=z,h(r.object)),$=d(_,C,U,V),$&&g(_,C,U,V),V!==null&&t.update(V,n.ELEMENT_ARRAY_BUFFER),($||o)&&(o=!1,M(_,P,U,C),V!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,t.get(V).buffer))}function l(){return n.createVertexArray()}function h(_){return n.bindVertexArray(_)}function c(_){return n.deleteVertexArray(_)}function u(_,P,U){let C=U.wireframe===!0,V=i[_.id];V===void 0&&(V={},i[_.id]=V);let $=V[P.id];$===void 0&&($={},V[P.id]=$);let z=$[C];return z===void 0&&(z=p(l()),$[C]=z),z}function p(_){let P=[],U=[],C=[];for(let V=0;V<e;V++)P[V]=0,U[V]=0,C[V]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:P,enabledAttributes:U,attributeDivisors:C,object:_,attributes:{},index:null}}function d(_,P,U,C){let V=r.attributes,$=P.attributes,z=0,K=U.getAttributes();for(let G in K)if(K[G].location>=0){let nt=V[G],mt=$[G];if(mt===void 0&&(G==="instanceMatrix"&&_.instanceMatrix&&(mt=_.instanceMatrix),G==="instanceColor"&&_.instanceColor&&(mt=_.instanceColor)),nt===void 0||nt.attribute!==mt||mt&&nt.data!==mt.data)return!0;z++}return r.attributesNum!==z||r.index!==C}function g(_,P,U,C){let V={},$=P.attributes,z=0,K=U.getAttributes();for(let G in K)if(K[G].location>=0){let nt=$[G];nt===void 0&&(G==="instanceMatrix"&&_.instanceMatrix&&(nt=_.instanceMatrix),G==="instanceColor"&&_.instanceColor&&(nt=_.instanceColor));let mt={};mt.attribute=nt,nt&&nt.data&&(mt.data=nt.data),V[G]=mt,z++}r.attributes=V,r.attributesNum=z,r.index=C}function x(){let _=r.newAttributes;for(let P=0,U=_.length;P<U;P++)_[P]=0}function m(_){f(_,0)}function f(_,P){let U=r.newAttributes,C=r.enabledAttributes,V=r.attributeDivisors;U[_]=1,C[_]===0&&(n.enableVertexAttribArray(_),C[_]=1),V[_]!==P&&(n.vertexAttribDivisor(_,P),V[_]=P)}function w(){let _=r.newAttributes,P=r.enabledAttributes;for(let U=0,C=P.length;U<C;U++)P[U]!==_[U]&&(n.disableVertexAttribArray(U),P[U]=0)}function b(_,P,U,C,V,$,z){z===!0?n.vertexAttribIPointer(_,P,U,V,$):n.vertexAttribPointer(_,P,U,C,V,$)}function M(_,P,U,C){x();let V=C.attributes,$=U.getAttributes(),z=P.defaultAttributeValues;for(let K in $){let G=$[K];if(G.location>=0){let lt=V[K];if(lt===void 0&&(K==="instanceMatrix"&&_.instanceMatrix&&(lt=_.instanceMatrix),K==="instanceColor"&&_.instanceColor&&(lt=_.instanceColor)),lt!==void 0){let nt=lt.normalized,mt=lt.itemSize,Ot=t.get(lt);if(Ot===void 0)continue;let Wt=Ot.buffer,Z=Ot.type,ut=Ot.bytesPerElement,It=Z===n.INT||Z===n.UNSIGNED_INT||lt.gpuType===lh;if(lt.isInterleavedBufferAttribute){let gt=lt.data,rt=gt.stride,pt=lt.offset;if(gt.isInstancedInterleavedBuffer){for(let ot=0;ot<G.locationSize;ot++)f(G.location+ot,gt.meshPerAttribute);_.isInstancedMesh!==!0&&C._maxInstanceCount===void 0&&(C._maxInstanceCount=gt.meshPerAttribute*gt.count)}else for(let ot=0;ot<G.locationSize;ot++)m(G.location+ot);n.bindBuffer(n.ARRAY_BUFFER,Wt);for(let ot=0;ot<G.locationSize;ot++)b(G.location+ot,mt/G.locationSize,Z,nt,rt*ut,(pt+mt/G.locationSize*ot)*ut,It)}else{if(lt.isInstancedBufferAttribute){for(let gt=0;gt<G.locationSize;gt++)f(G.location+gt,lt.meshPerAttribute);_.isInstancedMesh!==!0&&C._maxInstanceCount===void 0&&(C._maxInstanceCount=lt.meshPerAttribute*lt.count)}else for(let gt=0;gt<G.locationSize;gt++)m(G.location+gt);n.bindBuffer(n.ARRAY_BUFFER,Wt);for(let gt=0;gt<G.locationSize;gt++)b(G.location+gt,mt/G.locationSize,Z,nt,mt*ut,mt/G.locationSize*gt*ut,It)}}else if(z!==void 0){let nt=z[K];if(nt!==void 0)switch(nt.length){case 2:n.vertexAttrib2fv(G.location,nt);break;case 3:n.vertexAttrib3fv(G.location,nt);break;case 4:n.vertexAttrib4fv(G.location,nt);break;default:n.vertexAttrib1fv(G.location,nt)}}}}w()}function O(){I();for(let _ in i){let P=i[_];for(let U in P){let C=P[U];for(let V in C)c(C[V].object),delete C[V];delete P[U]}delete i[_]}}function E(_){if(i[_.id]===void 0)return;let P=i[_.id];for(let U in P){let C=P[U];for(let V in C)c(C[V].object),delete C[V];delete P[U]}delete i[_.id]}function R(_){for(let P in i){let U=i[P];if(U[_.id]===void 0)continue;let C=U[_.id];for(let V in C)c(C[V].object),delete C[V];delete U[_.id]}}function I(){v(),o=!0,r!==s&&(r=s,h(r.object))}function v(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:I,resetDefaultState:v,dispose:O,releaseStatesOfGeometry:E,releaseStatesOfProgram:R,initAttributes:x,enableAttribute:m,disableUnusedAttributes:w}}function M_(n,t,e){let i;function s(h){i=h}function r(h,c){n.drawArrays(i,h,c),e.update(c,i,1)}function o(h,c,u){u!==0&&(n.drawArraysInstanced(i,h,c,u),e.update(c,i,u))}function a(h,c,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,h,0,c,0,u);let d=0;for(let g=0;g<u;g++)d+=c[g];e.update(d,i,1)}function l(h,c,u,p){if(u===0)return;let d=t.get("WEBGL_multi_draw");if(d===null)for(let g=0;g<h.length;g++)o(h[g],c[g],p[g]);else{d.multiDrawArraysInstancedWEBGL(i,h,0,c,0,p,0,u);let g=0;for(let x=0;x<u;x++)g+=c[x]*p[x];e.update(g,i,1)}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=l}function w_(n,t,e,i){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let R=t.get("EXT_texture_filter_anisotropic");s=n.getParameter(R.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(R){return!(R!==bn&&i.convert(R)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(R){let I=R===Or&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(R!==jn&&i.convert(R)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&R!==Xn&&!I)}function l(R){if(R==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";R="mediump"}return R==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let h=e.precision!==void 0?e.precision:"highp",c=l(h);c!==h&&(console.warn("THREE.WebGLRenderer:",h,"not supported, using",c,"instead."),h=c);let u=e.logarithmicDepthBuffer===!0,p=e.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),d=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),g=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=n.getParameter(n.MAX_TEXTURE_SIZE),m=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),f=n.getParameter(n.MAX_VERTEX_ATTRIBS),w=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),b=n.getParameter(n.MAX_VARYING_VECTORS),M=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),O=g>0,E=n.getParameter(n.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:h,logarithmicDepthBuffer:u,reverseDepthBuffer:p,maxTextures:d,maxVertexTextures:g,maxTextureSize:x,maxCubemapSize:m,maxAttributes:f,maxVertexUniforms:w,maxVaryings:b,maxFragmentUniforms:M,vertexTextures:O,maxSamples:E}}function S_(n){let t=this,e=null,i=0,s=!1,r=!1,o=new vn,a=new Zt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,p){let d=u.length!==0||p||i!==0||s;return s=p,i=u.length,d},this.beginShadows=function(){r=!0,c(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,p){e=c(u,p,0)},this.setState=function(u,p,d){let g=u.clippingPlanes,x=u.clipIntersection,m=u.clipShadows,f=n.get(u);if(!s||g===null||g.length===0||r&&!m)r?c(null):h();else{let w=r?0:i,b=w*4,M=f.clippingState||null;l.value=M,M=c(g,p,b,d);for(let O=0;O!==b;++O)M[O]=e[O];f.clippingState=M,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=w}};function h(){l.value!==e&&(l.value=e,l.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function c(u,p,d,g){let x=u!==null?u.length:0,m=null;if(x!==0){if(m=l.value,g!==!0||m===null){let f=d+x*4,w=p.matrixWorldInverse;a.getNormalMatrix(w),(m===null||m.length<f)&&(m=new Float32Array(f));for(let b=0,M=d;b!==x;++b,M+=4)o.copy(u[b]).applyMatrix4(w,a),o.normal.toArray(m,M),m[M+3]=o.constant}l.value=m,l.needsUpdate=!0}return t.numPlanes=x,t.numIntersection=0,m}}function E_(n){let t=new WeakMap;function e(o,a){return a===Zl?o.mapping=Os:a===jl&&(o.mapping=Fs),o}function i(o){if(o&&o.isTexture){let a=o.mapping;if(a===Zl||a===jl)if(t.has(o)){let l=t.get(o).texture;return e(l,o.mapping)}else{let l=o.image;if(l&&l.height>0){let h=new Pc(l.height);return h.fromEquirectangularTexture(n,o),t.set(o,h),o.addEventListener("dispose",s),e(h.texture,o.mapping)}else return null}}return o}function s(o){let a=o.target;a.removeEventListener("dispose",s);let l=t.get(a);l!==void 0&&(t.delete(a),l.dispose())}function r(){t=new WeakMap}return{get:i,dispose:r}}function T_(n){let t=[],e=[],i=[],s=n,r=n-Ps+1+fu.length;for(let o=0;o<r;o++){let a=Math.pow(2,s);e.push(a);let l=1/a;o>n-Ps?l=fu[o-n+Ps-1]:o===0&&(l=0),i.push(l);let h=1/(a-2),c=-h,u=1+h,p=[c,c,u,c,u,u,c,c,u,u,c,u],d=6,g=6,x=3,m=2,f=1,w=new Float32Array(x*g*d),b=new Float32Array(m*g*d),M=new Float32Array(f*g*d);for(let E=0;E<d;E++){let R=E%3*2/3-1,I=E>2?0:-1,v=[R,I,0,R+2/3,I,0,R+2/3,I+1,0,R,I,0,R+2/3,I+1,0,R,I+1,0];w.set(v,x*g*E),b.set(p,m*g*E);let _=[E,E,E,E,E,E];M.set(_,f*g*E)}let O=new $e;O.setAttribute("position",new Qe(w,x)),O.setAttribute("uv",new Qe(b,m)),O.setAttribute("faceIndex",new Qe(M,f)),t.push(O),s>Ps&&s--}return{lodPlanes:t,sizeLods:e,sigmas:i}}function xu(n,t,e){let i=new Jn(n,t,e);return i.texture.mapping=da,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Eo(n,t,e,i,s){n.viewport.set(t,e,i,s),n.scissor.set(t,e,i,s)}function A_(n,t,e){let i=new Float32Array(Gi),s=new F(0,1,0);return new Nn({name:"SphericalGaussianBlur",defines:{n:Gi,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${n}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:mh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:_i,depthTest:!1,depthWrite:!1})}function _u(){return new Nn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:mh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:_i,depthTest:!1,depthWrite:!1})}function vu(){return new Nn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:mh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:_i,depthTest:!1,depthWrite:!1})}function mh(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function C_(n){let t=new WeakMap,e=null;function i(a){if(a&&a.isTexture){let l=a.mapping,h=l===Zl||l===jl,c=l===Os||l===Fs;if(h||c){let u=t.get(a),p=u!==void 0?u.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==p)return e===null&&(e=new Zo(n)),u=h?e.fromEquirectangular(a,u):e.fromCubemap(a,u),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),u.texture;if(u!==void 0)return u.texture;{let d=a.image;return h&&d&&d.height>0||c&&d&&s(d)?(e===null&&(e=new Zo(n)),u=h?e.fromEquirectangular(a):e.fromCubemap(a),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),a.addEventListener("dispose",r),u.texture):null}}}return a}function s(a){let l=0,h=6;for(let c=0;c<h;c++)a[c]!==void 0&&l++;return l===h}function r(a){let l=a.target;l.removeEventListener("dispose",r);let h=t.get(l);h!==void 0&&(t.delete(l),h.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:i,dispose:o}}function R_(n){let t={};function e(i){if(t[i]!==void 0)return t[i];let s;switch(i){case"WEBGL_depth_texture":s=n.getExtension("WEBGL_depth_texture")||n.getExtension("MOZ_WEBGL_depth_texture")||n.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=n.getExtension("EXT_texture_filter_anisotropic")||n.getExtension("MOZ_EXT_texture_filter_anisotropic")||n.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=n.getExtension("WEBGL_compressed_texture_s3tc")||n.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=n.getExtension("WEBGL_compressed_texture_pvrtc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=n.getExtension(i)}return t[i]=s,s}return{has:function(i){return e(i)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(i){let s=e(i);return s===null&&wr("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function P_(n,t,e,i){let s={},r=new WeakMap;function o(u){let p=u.target;p.index!==null&&t.remove(p.index);for(let g in p.attributes)t.remove(p.attributes[g]);for(let g in p.morphAttributes){let x=p.morphAttributes[g];for(let m=0,f=x.length;m<f;m++)t.remove(x[m])}p.removeEventListener("dispose",o),delete s[p.id];let d=r.get(p);d&&(t.remove(d),r.delete(p)),i.releaseStatesOfGeometry(p),p.isInstancedBufferGeometry===!0&&delete p._maxInstanceCount,e.memory.geometries--}function a(u,p){return s[p.id]===!0||(p.addEventListener("dispose",o),s[p.id]=!0,e.memory.geometries++),p}function l(u){let p=u.attributes;for(let g in p)t.update(p[g],n.ARRAY_BUFFER);let d=u.morphAttributes;for(let g in d){let x=d[g];for(let m=0,f=x.length;m<f;m++)t.update(x[m],n.ARRAY_BUFFER)}}function h(u){let p=[],d=u.index,g=u.attributes.position,x=0;if(d!==null){let w=d.array;x=d.version;for(let b=0,M=w.length;b<M;b+=3){let O=w[b+0],E=w[b+1],R=w[b+2];p.push(O,E,E,R,R,O)}}else if(g!==void 0){let w=g.array;x=g.version;for(let b=0,M=w.length/3-1;b<M;b+=3){let O=b+0,E=b+1,R=b+2;p.push(O,E,E,R,R,O)}}else return;let m=new(hp(p)?Wo:Go)(p,1);m.version=x;let f=r.get(u);f&&t.remove(f),r.set(u,m)}function c(u){let p=r.get(u);if(p){let d=u.index;d!==null&&p.version<d.version&&h(u)}else h(u);return r.get(u)}return{get:a,update:l,getWireframeAttribute:c}}function I_(n,t,e){let i;function s(p){i=p}let r,o;function a(p){r=p.type,o=p.bytesPerElement}function l(p,d){n.drawElements(i,d,r,p*o),e.update(d,i,1)}function h(p,d,g){g!==0&&(n.drawElementsInstanced(i,d,r,p*o,g),e.update(d,i,g))}function c(p,d,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,d,0,r,p,0,g);let m=0;for(let f=0;f<g;f++)m+=d[f];e.update(m,i,1)}function u(p,d,g,x){if(g===0)return;let m=t.get("WEBGL_multi_draw");if(m===null)for(let f=0;f<p.length;f++)h(p[f]/o,d[f],x[f]);else{m.multiDrawElementsInstancedWEBGL(i,d,0,r,p,0,x,0,g);let f=0;for(let w=0;w<g;w++)f+=d[w]*x[w];e.update(f,i,1)}}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=h,this.renderMultiDraw=c,this.renderMultiDrawInstances=u}function L_(n){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,o,a){switch(e.calls++,o){case n.TRIANGLES:e.triangles+=a*(r/3);break;case n.LINES:e.lines+=a*(r/2);break;case n.LINE_STRIP:e.lines+=a*(r-1);break;case n.LINE_LOOP:e.lines+=a*r;break;case n.POINTS:e.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:i}}function D_(n,t,e){let i=new WeakMap,s=new pe;function r(o,a,l){let h=o.morphTargetInfluences,c=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=c!==void 0?c.length:0,p=i.get(a);if(p===void 0||p.count!==u){let v=function(){R.dispose(),i.delete(a),a.removeEventListener("dispose",v)};p!==void 0&&p.texture.dispose();let d=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,x=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],f=a.morphAttributes.normal||[],w=a.morphAttributes.color||[],b=0;d===!0&&(b=1),g===!0&&(b=2),x===!0&&(b=3);let M=a.attributes.position.count*b,O=1;M>t.maxTextureSize&&(O=Math.ceil(M/t.maxTextureSize),M=t.maxTextureSize);let E=new Float32Array(M*O*4*u),R=new $o(E,M,O,u);R.type=Xn,R.needsUpdate=!0;let I=b*4;for(let _=0;_<u;_++){let P=m[_],U=f[_],C=w[_],V=M*O*4*_;for(let $=0;$<P.count;$++){let z=$*I;d===!0&&(s.fromBufferAttribute(P,$),E[V+z+0]=s.x,E[V+z+1]=s.y,E[V+z+2]=s.z,E[V+z+3]=0),g===!0&&(s.fromBufferAttribute(U,$),E[V+z+4]=s.x,E[V+z+5]=s.y,E[V+z+6]=s.z,E[V+z+7]=0),x===!0&&(s.fromBufferAttribute(C,$),E[V+z+8]=s.x,E[V+z+9]=s.y,E[V+z+10]=s.z,E[V+z+11]=C.itemSize===4?s.w:1)}}p={count:u,texture:R,size:new Nt(M,O)},i.set(a,p),a.addEventListener("dispose",v)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(n,"morphTexture",o.morphTexture,e);else{let d=0;for(let x=0;x<h.length;x++)d+=h[x];let g=a.morphTargetsRelative?1:1-d;l.getUniforms().setValue(n,"morphTargetBaseInfluence",g),l.getUniforms().setValue(n,"morphTargetInfluences",h)}l.getUniforms().setValue(n,"morphTargetsTexture",p.texture,e),l.getUniforms().setValue(n,"morphTargetsTextureSize",p.size)}return{update:r}}function N_(n,t,e,i){let s=new WeakMap;function r(l){let h=i.render.frame,c=l.geometry,u=t.get(l,c);if(s.get(u)!==h&&(t.update(u),s.set(u,h)),l.isInstancedMesh&&(l.hasEventListener("dispose",a)===!1&&l.addEventListener("dispose",a),s.get(l)!==h&&(e.update(l.instanceMatrix,n.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,n.ARRAY_BUFFER),s.set(l,h))),l.isSkinnedMesh){let p=l.skeleton;s.get(p)!==h&&(p.update(),s.set(p,h))}return u}function o(){s=new WeakMap}function a(l){let h=l.target;h.removeEventListener("dispose",a),e.remove(h.instanceMatrix),h.instanceColor!==null&&e.remove(h.instanceColor)}return{update:r,dispose:o}}function Zs(n,t,e){let i=n[0];if(i<=0||i>0)return n;let s=t*e,r=bu[s];if(r===void 0&&(r=new Float32Array(s),bu[s]=r),t!==0){i.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,n[o].toArray(r,a)}return r}function Se(n,t){if(n.length!==t.length)return!1;for(let e=0,i=n.length;e<i;e++)if(n[e]!==t[e])return!1;return!0}function Ee(n,t){for(let e=0,i=t.length;e<i;e++)n[e]=t[e]}function pa(n,t){let e=Mu[t];e===void 0&&(e=new Int32Array(t),Mu[t]=e);for(let i=0;i!==t;++i)e[i]=n.allocateTextureUnit();return e}function U_(n,t){let e=this.cache;e[0]!==t&&(n.uniform1f(this.addr,t),e[0]=t)}function k_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Se(e,t))return;n.uniform2fv(this.addr,t),Ee(e,t)}}function O_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(n.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Se(e,t))return;n.uniform3fv(this.addr,t),Ee(e,t)}}function F_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Se(e,t))return;n.uniform4fv(this.addr,t),Ee(e,t)}}function B_(n,t){let e=this.cache,i=t.elements;if(i===void 0){if(Se(e,t))return;n.uniformMatrix2fv(this.addr,!1,t),Ee(e,t)}else{if(Se(e,i))return;Eu.set(i),n.uniformMatrix2fv(this.addr,!1,Eu),Ee(e,i)}}function z_(n,t){let e=this.cache,i=t.elements;if(i===void 0){if(Se(e,t))return;n.uniformMatrix3fv(this.addr,!1,t),Ee(e,t)}else{if(Se(e,i))return;Su.set(i),n.uniformMatrix3fv(this.addr,!1,Su),Ee(e,i)}}function H_(n,t){let e=this.cache,i=t.elements;if(i===void 0){if(Se(e,t))return;n.uniformMatrix4fv(this.addr,!1,t),Ee(e,t)}else{if(Se(e,i))return;wu.set(i),n.uniformMatrix4fv(this.addr,!1,wu),Ee(e,i)}}function V_(n,t){let e=this.cache;e[0]!==t&&(n.uniform1i(this.addr,t),e[0]=t)}function $_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Se(e,t))return;n.uniform2iv(this.addr,t),Ee(e,t)}}function G_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Se(e,t))return;n.uniform3iv(this.addr,t),Ee(e,t)}}function W_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Se(e,t))return;n.uniform4iv(this.addr,t),Ee(e,t)}}function X_(n,t){let e=this.cache;e[0]!==t&&(n.uniform1ui(this.addr,t),e[0]=t)}function q_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Se(e,t))return;n.uniform2uiv(this.addr,t),Ee(e,t)}}function Y_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Se(e,t))return;n.uniform3uiv(this.addr,t),Ee(e,t)}}function Z_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Se(e,t))return;n.uniform4uiv(this.addr,t),Ee(e,t)}}function j_(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);let r;this.type===n.SAMPLER_2D_SHADOW?(yu.compareFunction=lp,r=yu):r=fp,e.setTexture2D(t||r,s)}function K_(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture3D(t||gp,s)}function J_(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTextureCube(t||xp,s)}function Q_(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture2DArray(t||mp,s)}function tv(n){switch(n){case 5126:return U_;case 35664:return k_;case 35665:return O_;case 35666:return F_;case 35674:return B_;case 35675:return z_;case 35676:return H_;case 5124:case 35670:return V_;case 35667:case 35671:return $_;case 35668:case 35672:return G_;case 35669:case 35673:return W_;case 5125:return X_;case 36294:return q_;case 36295:return Y_;case 36296:return Z_;case 35678:case 36198:case 36298:case 36306:case 35682:return j_;case 35679:case 36299:case 36307:return K_;case 35680:case 36300:case 36308:case 36293:return J_;case 36289:case 36303:case 36311:case 36292:return Q_}}function ev(n,t){n.uniform1fv(this.addr,t)}function nv(n,t){let e=Zs(t,this.size,2);n.uniform2fv(this.addr,e)}function iv(n,t){let e=Zs(t,this.size,3);n.uniform3fv(this.addr,e)}function sv(n,t){let e=Zs(t,this.size,4);n.uniform4fv(this.addr,e)}function rv(n,t){let e=Zs(t,this.size,4);n.uniformMatrix2fv(this.addr,!1,e)}function ov(n,t){let e=Zs(t,this.size,9);n.uniformMatrix3fv(this.addr,!1,e)}function av(n,t){let e=Zs(t,this.size,16);n.uniformMatrix4fv(this.addr,!1,e)}function lv(n,t){n.uniform1iv(this.addr,t)}function cv(n,t){n.uniform2iv(this.addr,t)}function hv(n,t){n.uniform3iv(this.addr,t)}function dv(n,t){n.uniform4iv(this.addr,t)}function uv(n,t){n.uniform1uiv(this.addr,t)}function pv(n,t){n.uniform2uiv(this.addr,t)}function fv(n,t){n.uniform3uiv(this.addr,t)}function mv(n,t){n.uniform4uiv(this.addr,t)}function gv(n,t,e){let i=this.cache,s=t.length,r=pa(e,s);Se(i,r)||(n.uniform1iv(this.addr,r),Ee(i,r));for(let o=0;o!==s;++o)e.setTexture2D(t[o]||fp,r[o])}function xv(n,t,e){let i=this.cache,s=t.length,r=pa(e,s);Se(i,r)||(n.uniform1iv(this.addr,r),Ee(i,r));for(let o=0;o!==s;++o)e.setTexture3D(t[o]||gp,r[o])}function _v(n,t,e){let i=this.cache,s=t.length,r=pa(e,s);Se(i,r)||(n.uniform1iv(this.addr,r),Ee(i,r));for(let o=0;o!==s;++o)e.setTextureCube(t[o]||xp,r[o])}function vv(n,t,e){let i=this.cache,s=t.length,r=pa(e,s);Se(i,r)||(n.uniform1iv(this.addr,r),Ee(i,r));for(let o=0;o!==s;++o)e.setTexture2DArray(t[o]||mp,r[o])}function yv(n){switch(n){case 5126:return ev;case 35664:return nv;case 35665:return iv;case 35666:return sv;case 35674:return rv;case 35675:return ov;case 35676:return av;case 5124:case 35670:return lv;case 35667:case 35671:return cv;case 35668:case 35672:return hv;case 35669:case 35673:return dv;case 5125:return uv;case 36294:return pv;case 36295:return fv;case 36296:return mv;case 35678:case 36198:case 36298:case 36306:case 35682:return gv;case 35679:case 36299:case 36307:return xv;case 35680:case 36300:case 36308:case 36293:return _v;case 36289:case 36303:case 36311:case 36292:return vv}}function Tu(n,t){n.seq.push(t),n.map[t.id]=t}function bv(n,t,e){let i=n.name,s=i.length;for(Dl.lastIndex=0;;){let r=Dl.exec(i),o=Dl.lastIndex,a=r[1],l=r[2]==="]",h=r[3];if(l&&(a=a|0),h===void 0||h==="["&&o+2===s){Tu(e,h===void 0?new Ic(a,n,t):new Lc(a,n,t));break}else{let u=e.map[a];u===void 0&&(u=new Dc(a),Tu(e,u)),e=u}}}function Au(n,t,e){let i=n.createShader(t);return n.shaderSource(i,e),n.compileShader(i),i}function Sv(n,t){let e=n.split(`
`),i=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=s;o<r;o++){let a=o+1;i.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return i.join(`
`)}function Ev(n){ie._getMatrix(Cu,ie.workingColorSpace,n);let t=`mat3( ${Cu.elements.map(e=>e.toFixed(4))} )`;switch(ie.getTransfer(n)){case ua:return[t,"LinearTransferOETF"];case ae:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",n),[t,"LinearTransferOETF"]}}function Ru(n,t,e){let i=n.getShaderParameter(t,n.COMPILE_STATUS),s=n.getShaderInfoLog(t).trim();if(i&&s==="")return"";let r=/ERROR: 0:(\d+)/.exec(s);if(r){let o=parseInt(r[1]);return e.toUpperCase()+`

`+s+`

`+Sv(n.getShaderSource(t),o)}else return s}function Tv(n,t){let e=Ev(t);return[`vec4 ${n}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function Av(n,t){let e;switch(t){case Om:e="Linear";break;case Fm:e="Reinhard";break;case Bm:e="Cineon";break;case zm:e="ACESFilmic";break;case Vm:e="AgX";break;case $m:e="Neutral";break;case Hm:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+n+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}function Cv(){ie.getLuminanceCoefficients(To);let n=To.x.toFixed(4),t=To.y.toFixed(4),e=To.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Rv(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Sr).join(`
`)}function Pv(n){let t=[];for(let e in n){let i=n[e];i!==!1&&t.push("#define "+e+" "+i)}return t.join(`
`)}function Iv(n,t){let e={},i=n.getProgramParameter(t,n.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){let r=n.getActiveAttrib(t,s),o=r.name,a=1;r.type===n.FLOAT_MAT2&&(a=2),r.type===n.FLOAT_MAT3&&(a=3),r.type===n.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:n.getAttribLocation(t,o),locationSize:a}}return e}function Sr(n){return n!==""}function Pu(n,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Iu(n,t){return n.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}function Nc(n){return n.replace(Lv,Nv)}function Nv(n,t){let e=te[t];if(e===void 0){let i=Dv.get(t);if(i!==void 0)e=te[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,i);else throw new Error("Can not resolve #include <"+t+">")}return Nc(e)}function Lu(n){return n.replace(Uv,kv)}function kv(n,t,e,i){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Du(n){let t=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	precision ${n.precision} sampler3D;
	precision ${n.precision} sampler2DArray;
	precision ${n.precision} sampler2DShadow;
	precision ${n.precision} samplerCubeShadow;
	precision ${n.precision} sampler2DArrayShadow;
	precision ${n.precision} isampler2D;
	precision ${n.precision} isampler3D;
	precision ${n.precision} isamplerCube;
	precision ${n.precision} isampler2DArray;
	precision ${n.precision} usampler2D;
	precision ${n.precision} usampler3D;
	precision ${n.precision} usamplerCube;
	precision ${n.precision} usampler2DArray;
	`;return n.precision==="highp"?t+=`
#define HIGH_PRECISION`:n.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function Ov(n){let t="SHADOWMAP_TYPE_BASIC";return n.shadowMapType===Yu?t="SHADOWMAP_TYPE_PCF":n.shadowMapType===gm?t="SHADOWMAP_TYPE_PCF_SOFT":n.shadowMapType===Wn&&(t="SHADOWMAP_TYPE_VSM"),t}function Fv(n){let t="ENVMAP_TYPE_CUBE";if(n.envMap)switch(n.envMapMode){case Os:case Fs:t="ENVMAP_TYPE_CUBE";break;case da:t="ENVMAP_TYPE_CUBE_UV";break}return t}function Bv(n){let t="ENVMAP_MODE_REFLECTION";if(n.envMap)switch(n.envMapMode){case Fs:t="ENVMAP_MODE_REFRACTION";break}return t}function zv(n){let t="ENVMAP_BLENDING_NONE";if(n.envMap)switch(n.combine){case Zu:t="ENVMAP_BLENDING_MULTIPLY";break;case Um:t="ENVMAP_BLENDING_MIX";break;case km:t="ENVMAP_BLENDING_ADD";break}return t}function Hv(n){let t=n.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,i=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:i,maxMip:e}}function Vv(n,t,e,i){let s=n.getContext(),r=e.defines,o=e.vertexShader,a=e.fragmentShader,l=Ov(e),h=Fv(e),c=Bv(e),u=zv(e),p=Hv(e),d=Rv(e),g=Pv(r),x=s.createProgram(),m,f,w=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Sr).join(`
`),m.length>0&&(m+=`
`),f=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Sr).join(`
`),f.length>0&&(f+=`
`)):(m=[Du(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Sr).join(`
`),f=[Du(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.envMap?"#define "+c:"",e.envMap?"#define "+u:"",p?"#define CUBEUV_TEXEL_WIDTH "+p.texelWidth:"",p?"#define CUBEUV_TEXEL_HEIGHT "+p.texelHeight:"",p?"#define CUBEUV_MAX_MIP "+p.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==vi?"#define TONE_MAPPING":"",e.toneMapping!==vi?te.tonemapping_pars_fragment:"",e.toneMapping!==vi?Av("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",te.colorspace_pars_fragment,Tv("linearToOutputTexel",e.outputColorSpace),Cv(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Sr).join(`
`)),o=Nc(o),o=Pu(o,e),o=Iu(o,e),a=Nc(a),a=Pu(a,e),a=Iu(a,e),o=Lu(o),a=Lu(a),e.isRawShaderMaterial!==!0&&(w=`#version 300 es
`,m=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,f=["#define varying in",e.glslVersion===Xd?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Xd?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+f);let b=w+m+o,M=w+f+a,O=Au(s,s.VERTEX_SHADER,b),E=Au(s,s.FRAGMENT_SHADER,M);s.attachShader(x,O),s.attachShader(x,E),e.index0AttributeName!==void 0?s.bindAttribLocation(x,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(x,0,"position"),s.linkProgram(x);function R(P){if(n.debug.checkShaderErrors){let U=s.getProgramInfoLog(x).trim(),C=s.getShaderInfoLog(O).trim(),V=s.getShaderInfoLog(E).trim(),$=!0,z=!0;if(s.getProgramParameter(x,s.LINK_STATUS)===!1)if($=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(s,x,O,E);else{let K=Ru(s,O,"vertex"),G=Ru(s,E,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(x,s.VALIDATE_STATUS)+`

Material Name: `+P.name+`
Material Type: `+P.type+`

Program Info Log: `+U+`
`+K+`
`+G)}else U!==""?console.warn("THREE.WebGLProgram: Program Info Log:",U):(C===""||V==="")&&(z=!1);z&&(P.diagnostics={runnable:$,programLog:U,vertexShader:{log:C,prefix:m},fragmentShader:{log:V,prefix:f}})}s.deleteShader(O),s.deleteShader(E),I=new Us(s,x),v=Iv(s,x)}let I;this.getUniforms=function(){return I===void 0&&R(this),I};let v;this.getAttributes=function(){return v===void 0&&R(this),v};let _=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return _===!1&&(_=s.getProgramParameter(x,Mv)),_},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(x),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=wv++,this.cacheKey=t,this.usedTimes=1,this.program=x,this.vertexShader=O,this.fragmentShader=E,this}function Gv(n,t,e,i,s,r,o){let a=new Ir,l=new Uc,h=new Set,c=[],u=s.logarithmicDepthBuffer,p=s.vertexTextures,d=s.precision,g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function x(v){return h.add(v),v===0?"uv":`uv${v}`}function m(v,_,P,U,C){let V=U.fog,$=C.geometry,z=v.isMeshStandardMaterial?U.environment:null,K=(v.isMeshStandardMaterial?e:t).get(v.envMap||z),G=K&&K.mapping===da?K.image.height:null,lt=g[v.type];v.precision!==null&&(d=s.getMaxPrecision(v.precision),d!==v.precision&&console.warn("THREE.WebGLProgram.getParameters:",v.precision,"not supported, using",d,"instead."));let nt=$.morphAttributes.position||$.morphAttributes.normal||$.morphAttributes.color,mt=nt!==void 0?nt.length:0,Ot=0;$.morphAttributes.position!==void 0&&(Ot=1),$.morphAttributes.normal!==void 0&&(Ot=2),$.morphAttributes.color!==void 0&&(Ot=3);let Wt,Z,ut,It;if(lt){let Ft=In[lt];Wt=Ft.vertexShader,Z=Ft.fragmentShader}else Wt=v.vertexShader,Z=v.fragmentShader,l.update(v),ut=l.getVertexShaderID(v),It=l.getFragmentShaderID(v);let gt=n.getRenderTarget(),rt=n.state.buffers.depth.getReversed(),pt=C.isInstancedMesh===!0,ot=C.isBatchedMesh===!0,xt=!!v.map,ct=!!v.matcap,Tt=!!K,L=!!v.aoMap,At=!!v.lightMap,vt=!!v.bumpMap,Ut=!!v.normalMap,ft=!!v.displacementMap,Pt=!!v.emissiveMap,ht=!!v.metalnessMap,A=!!v.roughnessMap,y=v.anisotropy>0,k=v.clearcoat>0,j=v.dispersion>0,Q=v.iridescence>0,J=v.sheen>0,Rt=v.transmission>0,Mt=y&&!!v.anisotropyMap,Ct=k&&!!v.clearcoatMap,qt=k&&!!v.clearcoatNormalMap,dt=k&&!!v.clearcoatRoughnessMap,_t=Q&&!!v.iridescenceMap,Bt=Q&&!!v.iridescenceThicknessMap,Yt=J&&!!v.sheenColorMap,B=J&&!!v.sheenRoughnessMap,N=!!v.specularMap,H=!!v.specularColorMap,it=!!v.specularIntensityMap,T=Rt&&!!v.transmissionMap,Y=Rt&&!!v.thicknessMap,W=!!v.gradientMap,st=!!v.alphaMap,yt=v.alphaTest>0,at=!!v.alphaHash,Dt=!!v.extensions,Kt=vi;v.toneMapped&&(gt===null||gt.isXRRenderTarget===!0)&&(Kt=n.toneMapping);let wt={shaderID:lt,shaderType:v.type,shaderName:v.name,vertexShader:Wt,fragmentShader:Z,defines:v.defines,customVertexShaderID:ut,customFragmentShaderID:It,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:d,batching:ot,batchingColor:ot&&C._colorsTexture!==null,instancing:pt,instancingColor:pt&&C.instanceColor!==null,instancingMorph:pt&&C.morphTexture!==null,supportsVertexTextures:p,outputColorSpace:gt===null?n.outputColorSpace:gt.isXRRenderTarget===!0?gt.texture.colorSpace:qs,alphaToCoverage:!!v.alphaToCoverage,map:xt,matcap:ct,envMap:Tt,envMapMode:Tt&&K.mapping,envMapCubeUVHeight:G,aoMap:L,lightMap:At,bumpMap:vt,normalMap:Ut,displacementMap:p&&ft,emissiveMap:Pt,normalMapObjectSpace:Ut&&v.normalMapType===qm,normalMapTangentSpace:Ut&&v.normalMapType===ap,metalnessMap:ht,roughnessMap:A,anisotropy:y,anisotropyMap:Mt,clearcoat:k,clearcoatMap:Ct,clearcoatNormalMap:qt,clearcoatRoughnessMap:dt,dispersion:j,iridescence:Q,iridescenceMap:_t,iridescenceThicknessMap:Bt,sheen:J,sheenColorMap:Yt,sheenRoughnessMap:B,specularMap:N,specularColorMap:H,specularIntensityMap:it,transmission:Rt,transmissionMap:T,thicknessMap:Y,gradientMap:W,opaque:v.transparent===!1&&v.blending===Is&&v.alphaToCoverage===!1,alphaMap:st,alphaTest:yt,alphaHash:at,combine:v.combine,mapUv:xt&&x(v.map.channel),aoMapUv:L&&x(v.aoMap.channel),lightMapUv:At&&x(v.lightMap.channel),bumpMapUv:vt&&x(v.bumpMap.channel),normalMapUv:Ut&&x(v.normalMap.channel),displacementMapUv:ft&&x(v.displacementMap.channel),emissiveMapUv:Pt&&x(v.emissiveMap.channel),metalnessMapUv:ht&&x(v.metalnessMap.channel),roughnessMapUv:A&&x(v.roughnessMap.channel),anisotropyMapUv:Mt&&x(v.anisotropyMap.channel),clearcoatMapUv:Ct&&x(v.clearcoatMap.channel),clearcoatNormalMapUv:qt&&x(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:dt&&x(v.clearcoatRoughnessMap.channel),iridescenceMapUv:_t&&x(v.iridescenceMap.channel),iridescenceThicknessMapUv:Bt&&x(v.iridescenceThicknessMap.channel),sheenColorMapUv:Yt&&x(v.sheenColorMap.channel),sheenRoughnessMapUv:B&&x(v.sheenRoughnessMap.channel),specularMapUv:N&&x(v.specularMap.channel),specularColorMapUv:H&&x(v.specularColorMap.channel),specularIntensityMapUv:it&&x(v.specularIntensityMap.channel),transmissionMapUv:T&&x(v.transmissionMap.channel),thicknessMapUv:Y&&x(v.thicknessMap.channel),alphaMapUv:st&&x(v.alphaMap.channel),vertexTangents:!!$.attributes.tangent&&(Ut||y),vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!$.attributes.color&&$.attributes.color.itemSize===4,pointsUvs:C.isPoints===!0&&!!$.attributes.uv&&(xt||st),fog:!!V,useFog:v.fog===!0,fogExp2:!!V&&V.isFogExp2,flatShading:v.flatShading===!0,sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:u,reverseDepthBuffer:rt,skinning:C.isSkinnedMesh===!0,morphTargets:$.morphAttributes.position!==void 0,morphNormals:$.morphAttributes.normal!==void 0,morphColors:$.morphAttributes.color!==void 0,morphTargetsCount:mt,morphTextureStride:Ot,numDirLights:_.directional.length,numPointLights:_.point.length,numSpotLights:_.spot.length,numSpotLightMaps:_.spotLightMap.length,numRectAreaLights:_.rectArea.length,numHemiLights:_.hemi.length,numDirLightShadows:_.directionalShadowMap.length,numPointLightShadows:_.pointShadowMap.length,numSpotLightShadows:_.spotShadowMap.length,numSpotLightShadowsWithMaps:_.numSpotLightShadowsWithMaps,numLightProbes:_.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:v.dithering,shadowMapEnabled:n.shadowMap.enabled&&P.length>0,shadowMapType:n.shadowMap.type,toneMapping:Kt,decodeVideoTexture:xt&&v.map.isVideoTexture===!0&&ie.getTransfer(v.map.colorSpace)===ae,decodeVideoTextureEmissive:Pt&&v.emissiveMap.isVideoTexture===!0&&ie.getTransfer(v.emissiveMap.colorSpace)===ae,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===yn,flipSided:v.side===Xe,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:Dt&&v.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Dt&&v.extensions.multiDraw===!0||ot)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return wt.vertexUv1s=h.has(1),wt.vertexUv2s=h.has(2),wt.vertexUv3s=h.has(3),h.clear(),wt}function f(v){let _=[];if(v.shaderID?_.push(v.shaderID):(_.push(v.customVertexShaderID),_.push(v.customFragmentShaderID)),v.defines!==void 0)for(let P in v.defines)_.push(P),_.push(v.defines[P]);return v.isRawShaderMaterial===!1&&(w(_,v),b(_,v),_.push(n.outputColorSpace)),_.push(v.customProgramCacheKey),_.join()}function w(v,_){v.push(_.precision),v.push(_.outputColorSpace),v.push(_.envMapMode),v.push(_.envMapCubeUVHeight),v.push(_.mapUv),v.push(_.alphaMapUv),v.push(_.lightMapUv),v.push(_.aoMapUv),v.push(_.bumpMapUv),v.push(_.normalMapUv),v.push(_.displacementMapUv),v.push(_.emissiveMapUv),v.push(_.metalnessMapUv),v.push(_.roughnessMapUv),v.push(_.anisotropyMapUv),v.push(_.clearcoatMapUv),v.push(_.clearcoatNormalMapUv),v.push(_.clearcoatRoughnessMapUv),v.push(_.iridescenceMapUv),v.push(_.iridescenceThicknessMapUv),v.push(_.sheenColorMapUv),v.push(_.sheenRoughnessMapUv),v.push(_.specularMapUv),v.push(_.specularColorMapUv),v.push(_.specularIntensityMapUv),v.push(_.transmissionMapUv),v.push(_.thicknessMapUv),v.push(_.combine),v.push(_.fogExp2),v.push(_.sizeAttenuation),v.push(_.morphTargetsCount),v.push(_.morphAttributeCount),v.push(_.numDirLights),v.push(_.numPointLights),v.push(_.numSpotLights),v.push(_.numSpotLightMaps),v.push(_.numHemiLights),v.push(_.numRectAreaLights),v.push(_.numDirLightShadows),v.push(_.numPointLightShadows),v.push(_.numSpotLightShadows),v.push(_.numSpotLightShadowsWithMaps),v.push(_.numLightProbes),v.push(_.shadowMapType),v.push(_.toneMapping),v.push(_.numClippingPlanes),v.push(_.numClipIntersection),v.push(_.depthPacking)}function b(v,_){a.disableAll(),_.supportsVertexTextures&&a.enable(0),_.instancing&&a.enable(1),_.instancingColor&&a.enable(2),_.instancingMorph&&a.enable(3),_.matcap&&a.enable(4),_.envMap&&a.enable(5),_.normalMapObjectSpace&&a.enable(6),_.normalMapTangentSpace&&a.enable(7),_.clearcoat&&a.enable(8),_.iridescence&&a.enable(9),_.alphaTest&&a.enable(10),_.vertexColors&&a.enable(11),_.vertexAlphas&&a.enable(12),_.vertexUv1s&&a.enable(13),_.vertexUv2s&&a.enable(14),_.vertexUv3s&&a.enable(15),_.vertexTangents&&a.enable(16),_.anisotropy&&a.enable(17),_.alphaHash&&a.enable(18),_.batching&&a.enable(19),_.dispersion&&a.enable(20),_.batchingColor&&a.enable(21),v.push(a.mask),a.disableAll(),_.fog&&a.enable(0),_.useFog&&a.enable(1),_.flatShading&&a.enable(2),_.logarithmicDepthBuffer&&a.enable(3),_.reverseDepthBuffer&&a.enable(4),_.skinning&&a.enable(5),_.morphTargets&&a.enable(6),_.morphNormals&&a.enable(7),_.morphColors&&a.enable(8),_.premultipliedAlpha&&a.enable(9),_.shadowMapEnabled&&a.enable(10),_.doubleSided&&a.enable(11),_.flipSided&&a.enable(12),_.useDepthPacking&&a.enable(13),_.dithering&&a.enable(14),_.transmission&&a.enable(15),_.sheen&&a.enable(16),_.opaque&&a.enable(17),_.pointsUvs&&a.enable(18),_.decodeVideoTexture&&a.enable(19),_.decodeVideoTextureEmissive&&a.enable(20),_.alphaToCoverage&&a.enable(21),v.push(a.mask)}function M(v){let _=g[v.type],P;if(_){let U=In[_];P=Ng.clone(U.uniforms)}else P=v.uniforms;return P}function O(v,_){let P;for(let U=0,C=c.length;U<C;U++){let V=c[U];if(V.cacheKey===_){P=V,++P.usedTimes;break}}return P===void 0&&(P=new Vv(n,_,v,r),c.push(P)),P}function E(v){if(--v.usedTimes===0){let _=c.indexOf(v);c[_]=c[c.length-1],c.pop(),v.destroy()}}function R(v){l.remove(v)}function I(){l.dispose()}return{getParameters:m,getProgramCacheKey:f,getUniforms:M,acquireProgram:O,releaseProgram:E,releaseShaderCache:R,programs:c,dispose:I}}function Wv(){let n=new WeakMap;function t(o){return n.has(o)}function e(o){let a=n.get(o);return a===void 0&&(a={},n.set(o,a)),a}function i(o){n.delete(o)}function s(o,a,l){n.get(o)[a]=l}function r(){n=new WeakMap}return{has:t,get:e,remove:i,update:s,dispose:r}}function Xv(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.material.id!==t.material.id?n.material.id-t.material.id:n.z!==t.z?n.z-t.z:n.id-t.id}function Nu(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.z!==t.z?t.z-n.z:n.id-t.id}function Uu(){let n=[],t=0,e=[],i=[],s=[];function r(){t=0,e.length=0,i.length=0,s.length=0}function o(u,p,d,g,x,m){let f=n[t];return f===void 0?(f={id:u.id,object:u,geometry:p,material:d,groupOrder:g,renderOrder:u.renderOrder,z:x,group:m},n[t]=f):(f.id=u.id,f.object=u,f.geometry=p,f.material=d,f.groupOrder=g,f.renderOrder=u.renderOrder,f.z=x,f.group=m),t++,f}function a(u,p,d,g,x,m){let f=o(u,p,d,g,x,m);d.transmission>0?i.push(f):d.transparent===!0?s.push(f):e.push(f)}function l(u,p,d,g,x,m){let f=o(u,p,d,g,x,m);d.transmission>0?i.unshift(f):d.transparent===!0?s.unshift(f):e.unshift(f)}function h(u,p){e.length>1&&e.sort(u||Xv),i.length>1&&i.sort(p||Nu),s.length>1&&s.sort(p||Nu)}function c(){for(let u=t,p=n.length;u<p;u++){let d=n[u];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:e,transmissive:i,transparent:s,init:r,push:a,unshift:l,finish:c,sort:h}}function qv(){let n=new WeakMap;function t(i,s){let r=n.get(i),o;return r===void 0?(o=new Uu,n.set(i,[o])):s>=r.length?(o=new Uu,r.push(o)):o=r[s],o}function e(){n=new WeakMap}return{get:t,dispose:e}}function Yv(){let n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new F,color:new Xt};break;case"SpotLight":e={position:new F,direction:new F,color:new Xt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new F,color:new Xt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new F,skyColor:new Xt,groundColor:new Xt};break;case"RectAreaLight":e={color:new Xt,position:new F,halfWidth:new F,halfHeight:new F};break}return n[t.id]=e,e}}}function Zv(){let n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Nt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Nt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Nt,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[t.id]=e,e}}}function Kv(n,t){return(t.castShadow?2:0)-(n.castShadow?2:0)+(t.map?1:0)-(n.map?1:0)}function Jv(n){let t=new Yv,e=Zv(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let h=0;h<9;h++)i.probe.push(new F);let s=new F,r=new ne,o=new ne;function a(h){let c=0,u=0,p=0;for(let v=0;v<9;v++)i.probe[v].set(0,0,0);let d=0,g=0,x=0,m=0,f=0,w=0,b=0,M=0,O=0,E=0,R=0;h.sort(Kv);for(let v=0,_=h.length;v<_;v++){let P=h[v],U=P.color,C=P.intensity,V=P.distance,$=P.shadow&&P.shadow.map?P.shadow.map.texture:null;if(P.isAmbientLight)c+=U.r*C,u+=U.g*C,p+=U.b*C;else if(P.isLightProbe){for(let z=0;z<9;z++)i.probe[z].addScaledVector(P.sh.coefficients[z],C);R++}else if(P.isDirectionalLight){let z=t.get(P);if(z.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let K=P.shadow,G=e.get(P);G.shadowIntensity=K.intensity,G.shadowBias=K.bias,G.shadowNormalBias=K.normalBias,G.shadowRadius=K.radius,G.shadowMapSize=K.mapSize,i.directionalShadow[d]=G,i.directionalShadowMap[d]=$,i.directionalShadowMatrix[d]=P.shadow.matrix,w++}i.directional[d]=z,d++}else if(P.isSpotLight){let z=t.get(P);z.position.setFromMatrixPosition(P.matrixWorld),z.color.copy(U).multiplyScalar(C),z.distance=V,z.coneCos=Math.cos(P.angle),z.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),z.decay=P.decay,i.spot[x]=z;let K=P.shadow;if(P.map&&(i.spotLightMap[O]=P.map,O++,K.updateMatrices(P),P.castShadow&&E++),i.spotLightMatrix[x]=K.matrix,P.castShadow){let G=e.get(P);G.shadowIntensity=K.intensity,G.shadowBias=K.bias,G.shadowNormalBias=K.normalBias,G.shadowRadius=K.radius,G.shadowMapSize=K.mapSize,i.spotShadow[x]=G,i.spotShadowMap[x]=$,M++}x++}else if(P.isRectAreaLight){let z=t.get(P);z.color.copy(U).multiplyScalar(C),z.halfWidth.set(P.width*.5,0,0),z.halfHeight.set(0,P.height*.5,0),i.rectArea[m]=z,m++}else if(P.isPointLight){let z=t.get(P);if(z.color.copy(P.color).multiplyScalar(P.intensity),z.distance=P.distance,z.decay=P.decay,P.castShadow){let K=P.shadow,G=e.get(P);G.shadowIntensity=K.intensity,G.shadowBias=K.bias,G.shadowNormalBias=K.normalBias,G.shadowRadius=K.radius,G.shadowMapSize=K.mapSize,G.shadowCameraNear=K.camera.near,G.shadowCameraFar=K.camera.far,i.pointShadow[g]=G,i.pointShadowMap[g]=$,i.pointShadowMatrix[g]=P.shadow.matrix,b++}i.point[g]=z,g++}else if(P.isHemisphereLight){let z=t.get(P);z.skyColor.copy(P.color).multiplyScalar(C),z.groundColor.copy(P.groundColor).multiplyScalar(C),i.hemi[f]=z,f++}}m>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=Lt.LTC_FLOAT_1,i.rectAreaLTC2=Lt.LTC_FLOAT_2):(i.rectAreaLTC1=Lt.LTC_HALF_1,i.rectAreaLTC2=Lt.LTC_HALF_2)),i.ambient[0]=c,i.ambient[1]=u,i.ambient[2]=p;let I=i.hash;(I.directionalLength!==d||I.pointLength!==g||I.spotLength!==x||I.rectAreaLength!==m||I.hemiLength!==f||I.numDirectionalShadows!==w||I.numPointShadows!==b||I.numSpotShadows!==M||I.numSpotMaps!==O||I.numLightProbes!==R)&&(i.directional.length=d,i.spot.length=x,i.rectArea.length=m,i.point.length=g,i.hemi.length=f,i.directionalShadow.length=w,i.directionalShadowMap.length=w,i.pointShadow.length=b,i.pointShadowMap.length=b,i.spotShadow.length=M,i.spotShadowMap.length=M,i.directionalShadowMatrix.length=w,i.pointShadowMatrix.length=b,i.spotLightMatrix.length=M+O-E,i.spotLightMap.length=O,i.numSpotLightShadowsWithMaps=E,i.numLightProbes=R,I.directionalLength=d,I.pointLength=g,I.spotLength=x,I.rectAreaLength=m,I.hemiLength=f,I.numDirectionalShadows=w,I.numPointShadows=b,I.numSpotShadows=M,I.numSpotMaps=O,I.numLightProbes=R,i.version=jv++)}function l(h,c){let u=0,p=0,d=0,g=0,x=0,m=c.matrixWorldInverse;for(let f=0,w=h.length;f<w;f++){let b=h[f];if(b.isDirectionalLight){let M=i.directional[u];M.direction.setFromMatrixPosition(b.matrixWorld),s.setFromMatrixPosition(b.target.matrixWorld),M.direction.sub(s),M.direction.transformDirection(m),u++}else if(b.isSpotLight){let M=i.spot[d];M.position.setFromMatrixPosition(b.matrixWorld),M.position.applyMatrix4(m),M.direction.setFromMatrixPosition(b.matrixWorld),s.setFromMatrixPosition(b.target.matrixWorld),M.direction.sub(s),M.direction.transformDirection(m),d++}else if(b.isRectAreaLight){let M=i.rectArea[g];M.position.setFromMatrixPosition(b.matrixWorld),M.position.applyMatrix4(m),o.identity(),r.copy(b.matrixWorld),r.premultiply(m),o.extractRotation(r),M.halfWidth.set(b.width*.5,0,0),M.halfHeight.set(0,b.height*.5,0),M.halfWidth.applyMatrix4(o),M.halfHeight.applyMatrix4(o),g++}else if(b.isPointLight){let M=i.point[p];M.position.setFromMatrixPosition(b.matrixWorld),M.position.applyMatrix4(m),p++}else if(b.isHemisphereLight){let M=i.hemi[x];M.direction.setFromMatrixPosition(b.matrixWorld),M.direction.transformDirection(m),x++}}}return{setup:a,setupView:l,state:i}}function ku(n){let t=new Jv(n),e=[],i=[];function s(c){h.camera=c,e.length=0,i.length=0}function r(c){e.push(c)}function o(c){i.push(c)}function a(){t.setup(e)}function l(c){t.setupView(e,c)}let h={lightsArray:e,shadowsArray:i,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:h,setupLights:a,setupLightsView:l,pushLight:r,pushShadow:o}}function Qv(n){let t=new WeakMap;function e(s,r=0){let o=t.get(s),a;return o===void 0?(a=new ku(n),t.set(s,[a])):r>=o.length?(a=new ku(n),o.push(a)):a=o[r],a}function i(){t=new WeakMap}return{get:e,dispose:i}}function ny(n,t,e){let i=new Zi,s=new Nt,r=new Nt,o=new pe,a=new Oc({depthPacking:Xm}),l=new Fc,h={},c=e.maxTextureSize,u={[yi]:Xe,[Xe]:yi,[yn]:yn},p=new Nn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Nt},radius:{value:4}},vertexShader:ty,fragmentShader:ey}),d=p.clone();d.defines.HORIZONTAL_PASS=1;let g=new $e;g.setAttribute("position",new Qe(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new xe(g,p),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Yu;let f=this.type;this.render=function(E,R,I){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||E.length===0)return;let v=n.getRenderTarget(),_=n.getActiveCubeFace(),P=n.getActiveMipmapLevel(),U=n.state;U.setBlending(_i),U.buffers.color.setClear(1,1,1,1),U.buffers.depth.setTest(!0),U.setScissorTest(!1);let C=f!==Wn&&this.type===Wn,V=f===Wn&&this.type!==Wn;for(let $=0,z=E.length;$<z;$++){let K=E[$],G=K.shadow;if(G===void 0){console.warn("THREE.WebGLShadowMap:",K,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;s.copy(G.mapSize);let lt=G.getFrameExtents();if(s.multiply(lt),r.copy(G.mapSize),(s.x>c||s.y>c)&&(s.x>c&&(r.x=Math.floor(c/lt.x),s.x=r.x*lt.x,G.mapSize.x=r.x),s.y>c&&(r.y=Math.floor(c/lt.y),s.y=r.y*lt.y,G.mapSize.y=r.y)),G.map===null||C===!0||V===!0){let mt=this.type!==Wn?{minFilter:Mn,magFilter:Mn}:{};G.map!==null&&G.map.dispose(),G.map=new Jn(s.x,s.y,mt),G.map.texture.name=K.name+".shadowMap",G.camera.updateProjectionMatrix()}n.setRenderTarget(G.map),n.clear();let nt=G.getViewportCount();for(let mt=0;mt<nt;mt++){let Ot=G.getViewport(mt);o.set(r.x*Ot.x,r.y*Ot.y,r.x*Ot.z,r.y*Ot.w),U.viewport(o),G.updateMatrices(K,mt),i=G.getFrustum(),M(R,I,G.camera,K,this.type)}G.isPointLightShadow!==!0&&this.type===Wn&&w(G,I),G.needsUpdate=!1}f=this.type,m.needsUpdate=!1,n.setRenderTarget(v,_,P)};function w(E,R){let I=t.update(x);p.defines.VSM_SAMPLES!==E.blurSamples&&(p.defines.VSM_SAMPLES=E.blurSamples,d.defines.VSM_SAMPLES=E.blurSamples,p.needsUpdate=!0,d.needsUpdate=!0),E.mapPass===null&&(E.mapPass=new Jn(s.x,s.y)),p.uniforms.shadow_pass.value=E.map.texture,p.uniforms.resolution.value=E.mapSize,p.uniforms.radius.value=E.radius,n.setRenderTarget(E.mapPass),n.clear(),n.renderBufferDirect(R,null,I,p,x,null),d.uniforms.shadow_pass.value=E.mapPass.texture,d.uniforms.resolution.value=E.mapSize,d.uniforms.radius.value=E.radius,n.setRenderTarget(E.map),n.clear(),n.renderBufferDirect(R,null,I,d,x,null)}function b(E,R,I,v){let _=null,P=I.isPointLight===!0?E.customDistanceMaterial:E.customDepthMaterial;if(P!==void 0)_=P;else if(_=I.isPointLight===!0?l:a,n.localClippingEnabled&&R.clipShadows===!0&&Array.isArray(R.clippingPlanes)&&R.clippingPlanes.length!==0||R.displacementMap&&R.displacementScale!==0||R.alphaMap&&R.alphaTest>0||R.map&&R.alphaTest>0){let U=_.uuid,C=R.uuid,V=h[U];V===void 0&&(V={},h[U]=V);let $=V[C];$===void 0&&($=_.clone(),V[C]=$,R.addEventListener("dispose",O)),_=$}if(_.visible=R.visible,_.wireframe=R.wireframe,v===Wn?_.side=R.shadowSide!==null?R.shadowSide:R.side:_.side=R.shadowSide!==null?R.shadowSide:u[R.side],_.alphaMap=R.alphaMap,_.alphaTest=R.alphaTest,_.map=R.map,_.clipShadows=R.clipShadows,_.clippingPlanes=R.clippingPlanes,_.clipIntersection=R.clipIntersection,_.displacementMap=R.displacementMap,_.displacementScale=R.displacementScale,_.displacementBias=R.displacementBias,_.wireframeLinewidth=R.wireframeLinewidth,_.linewidth=R.linewidth,I.isPointLight===!0&&_.isMeshDistanceMaterial===!0){let U=n.properties.get(_);U.light=I}return _}function M(E,R,I,v,_){if(E.visible===!1)return;if(E.layers.test(R.layers)&&(E.isMesh||E.isLine||E.isPoints)&&(E.castShadow||E.receiveShadow&&_===Wn)&&(!E.frustumCulled||i.intersectsObject(E))){E.modelViewMatrix.multiplyMatrices(I.matrixWorldInverse,E.matrixWorld);let C=t.update(E),V=E.material;if(Array.isArray(V)){let $=C.groups;for(let z=0,K=$.length;z<K;z++){let G=$[z],lt=V[G.materialIndex];if(lt&&lt.visible){let nt=b(E,lt,v,_);E.onBeforeShadow(n,E,R,I,C,nt,G),n.renderBufferDirect(I,null,C,nt,E,G),E.onAfterShadow(n,E,R,I,C,nt,G)}}}else if(V.visible){let $=b(E,V,v,_);E.onBeforeShadow(n,E,R,I,C,$,null),n.renderBufferDirect(I,null,C,$,E,null),E.onAfterShadow(n,E,R,I,C,$,null)}}let U=E.children;for(let C=0,V=U.length;C<V;C++)M(U[C],R,I,v,_)}function O(E){E.target.removeEventListener("dispose",O);for(let I in h){let v=h[I],_=E.target.uuid;_ in v&&(v[_].dispose(),delete v[_])}}}function sy(n,t){function e(){let T=!1,Y=new pe,W=null,st=new pe(0,0,0,0);return{setMask:function(yt){W!==yt&&!T&&(n.colorMask(yt,yt,yt,yt),W=yt)},setLocked:function(yt){T=yt},setClear:function(yt,at,Dt,Kt,wt){wt===!0&&(yt*=Kt,at*=Kt,Dt*=Kt),Y.set(yt,at,Dt,Kt),st.equals(Y)===!1&&(n.clearColor(yt,at,Dt,Kt),st.copy(Y))},reset:function(){T=!1,W=null,st.set(-1,0,0,0)}}}function i(){let T=!1,Y=!1,W=null,st=null,yt=null;return{setReversed:function(at){if(Y!==at){let Dt=t.get("EXT_clip_control");Y?Dt.clipControlEXT(Dt.LOWER_LEFT_EXT,Dt.ZERO_TO_ONE_EXT):Dt.clipControlEXT(Dt.LOWER_LEFT_EXT,Dt.NEGATIVE_ONE_TO_ONE_EXT);let Kt=yt;yt=null,this.setClear(Kt)}Y=at},getReversed:function(){return Y},setTest:function(at){at?gt(n.DEPTH_TEST):rt(n.DEPTH_TEST)},setMask:function(at){W!==at&&!T&&(n.depthMask(at),W=at)},setFunc:function(at){if(Y&&(at=iy[at]),st!==at){switch(at){case Vl:n.depthFunc(n.NEVER);break;case $l:n.depthFunc(n.ALWAYS);break;case Gl:n.depthFunc(n.LESS);break;case ks:n.depthFunc(n.LEQUAL);break;case Wl:n.depthFunc(n.EQUAL);break;case Xl:n.depthFunc(n.GEQUAL);break;case ql:n.depthFunc(n.GREATER);break;case Yl:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}st=at}},setLocked:function(at){T=at},setClear:function(at){yt!==at&&(Y&&(at=1-at),n.clearDepth(at),yt=at)},reset:function(){T=!1,W=null,st=null,yt=null,Y=!1}}}function s(){let T=!1,Y=null,W=null,st=null,yt=null,at=null,Dt=null,Kt=null,wt=null;return{setTest:function(Ft){T||(Ft?gt(n.STENCIL_TEST):rt(n.STENCIL_TEST))},setMask:function(Ft){Y!==Ft&&!T&&(n.stencilMask(Ft),Y=Ft)},setFunc:function(Ft,Jt,Ye){(W!==Ft||st!==Jt||yt!==Ye)&&(n.stencilFunc(Ft,Jt,Ye),W=Ft,st=Jt,yt=Ye)},setOp:function(Ft,Jt,Ye){(at!==Ft||Dt!==Jt||Kt!==Ye)&&(n.stencilOp(Ft,Jt,Ye),at=Ft,Dt=Jt,Kt=Ye)},setLocked:function(Ft){T=Ft},setClear:function(Ft){wt!==Ft&&(n.clearStencil(Ft),wt=Ft)},reset:function(){T=!1,Y=null,W=null,st=null,yt=null,at=null,Dt=null,Kt=null,wt=null}}}let r=new e,o=new i,a=new s,l=new WeakMap,h=new WeakMap,c={},u={},p=new WeakMap,d=[],g=null,x=!1,m=null,f=null,w=null,b=null,M=null,O=null,E=null,R=new Xt(0,0,0),I=0,v=!1,_=null,P=null,U=null,C=null,V=null,$=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),z=!1,K=0,G=n.getParameter(n.VERSION);G.indexOf("WebGL")!==-1?(K=parseFloat(/^WebGL (\d)/.exec(G)[1]),z=K>=1):G.indexOf("OpenGL ES")!==-1&&(K=parseFloat(/^OpenGL ES (\d)/.exec(G)[1]),z=K>=2);let lt=null,nt={},mt=n.getParameter(n.SCISSOR_BOX),Ot=n.getParameter(n.VIEWPORT),Wt=new pe().fromArray(mt),Z=new pe().fromArray(Ot);function ut(T,Y,W,st){let yt=new Uint8Array(4),at=n.createTexture();n.bindTexture(T,at),n.texParameteri(T,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(T,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let Dt=0;Dt<W;Dt++)T===n.TEXTURE_3D||T===n.TEXTURE_2D_ARRAY?n.texImage3D(Y,0,n.RGBA,1,1,st,0,n.RGBA,n.UNSIGNED_BYTE,yt):n.texImage2D(Y+Dt,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,yt);return at}let It={};It[n.TEXTURE_2D]=ut(n.TEXTURE_2D,n.TEXTURE_2D,1),It[n.TEXTURE_CUBE_MAP]=ut(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),It[n.TEXTURE_2D_ARRAY]=ut(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),It[n.TEXTURE_3D]=ut(n.TEXTURE_3D,n.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),gt(n.DEPTH_TEST),o.setFunc(ks),vt(!1),Ut(Od),gt(n.CULL_FACE),L(_i);function gt(T){c[T]!==!0&&(n.enable(T),c[T]=!0)}function rt(T){c[T]!==!1&&(n.disable(T),c[T]=!1)}function pt(T,Y){return u[T]!==Y?(n.bindFramebuffer(T,Y),u[T]=Y,T===n.DRAW_FRAMEBUFFER&&(u[n.FRAMEBUFFER]=Y),T===n.FRAMEBUFFER&&(u[n.DRAW_FRAMEBUFFER]=Y),!0):!1}function ot(T,Y){let W=d,st=!1;if(T){W=p.get(Y),W===void 0&&(W=[],p.set(Y,W));let yt=T.textures;if(W.length!==yt.length||W[0]!==n.COLOR_ATTACHMENT0){for(let at=0,Dt=yt.length;at<Dt;at++)W[at]=n.COLOR_ATTACHMENT0+at;W.length=yt.length,st=!0}}else W[0]!==n.BACK&&(W[0]=n.BACK,st=!0);st&&n.drawBuffers(W)}function xt(T){return g!==T?(n.useProgram(T),g=T,!0):!1}let ct={[$i]:n.FUNC_ADD,[_m]:n.FUNC_SUBTRACT,[vm]:n.FUNC_REVERSE_SUBTRACT};ct[ym]=n.MIN,ct[bm]=n.MAX;let Tt={[Mm]:n.ZERO,[wm]:n.ONE,[Sm]:n.SRC_COLOR,[zl]:n.SRC_ALPHA,[Pm]:n.SRC_ALPHA_SATURATE,[Cm]:n.DST_COLOR,[Tm]:n.DST_ALPHA,[Em]:n.ONE_MINUS_SRC_COLOR,[Hl]:n.ONE_MINUS_SRC_ALPHA,[Rm]:n.ONE_MINUS_DST_COLOR,[Am]:n.ONE_MINUS_DST_ALPHA,[Im]:n.CONSTANT_COLOR,[Lm]:n.ONE_MINUS_CONSTANT_COLOR,[Dm]:n.CONSTANT_ALPHA,[Nm]:n.ONE_MINUS_CONSTANT_ALPHA};function L(T,Y,W,st,yt,at,Dt,Kt,wt,Ft){if(T===_i){x===!0&&(rt(n.BLEND),x=!1);return}if(x===!1&&(gt(n.BLEND),x=!0),T!==xm){if(T!==m||Ft!==v){if((f!==$i||M!==$i)&&(n.blendEquation(n.FUNC_ADD),f=$i,M=$i),Ft)switch(T){case Is:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Fd:n.blendFunc(n.ONE,n.ONE);break;case Bd:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case zd:n.blendFuncSeparate(n.ZERO,n.SRC_COLOR,n.ZERO,n.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",T);break}else switch(T){case Is:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Fd:n.blendFunc(n.SRC_ALPHA,n.ONE);break;case Bd:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case zd:n.blendFunc(n.ZERO,n.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",T);break}w=null,b=null,O=null,E=null,R.set(0,0,0),I=0,m=T,v=Ft}return}yt=yt||Y,at=at||W,Dt=Dt||st,(Y!==f||yt!==M)&&(n.blendEquationSeparate(ct[Y],ct[yt]),f=Y,M=yt),(W!==w||st!==b||at!==O||Dt!==E)&&(n.blendFuncSeparate(Tt[W],Tt[st],Tt[at],Tt[Dt]),w=W,b=st,O=at,E=Dt),(Kt.equals(R)===!1||wt!==I)&&(n.blendColor(Kt.r,Kt.g,Kt.b,wt),R.copy(Kt),I=wt),m=T,v=!1}function At(T,Y){T.side===yn?rt(n.CULL_FACE):gt(n.CULL_FACE);let W=T.side===Xe;Y&&(W=!W),vt(W),T.blending===Is&&T.transparent===!1?L(_i):L(T.blending,T.blendEquation,T.blendSrc,T.blendDst,T.blendEquationAlpha,T.blendSrcAlpha,T.blendDstAlpha,T.blendColor,T.blendAlpha,T.premultipliedAlpha),o.setFunc(T.depthFunc),o.setTest(T.depthTest),o.setMask(T.depthWrite),r.setMask(T.colorWrite);let st=T.stencilWrite;a.setTest(st),st&&(a.setMask(T.stencilWriteMask),a.setFunc(T.stencilFunc,T.stencilRef,T.stencilFuncMask),a.setOp(T.stencilFail,T.stencilZFail,T.stencilZPass)),Pt(T.polygonOffset,T.polygonOffsetFactor,T.polygonOffsetUnits),T.alphaToCoverage===!0?gt(n.SAMPLE_ALPHA_TO_COVERAGE):rt(n.SAMPLE_ALPHA_TO_COVERAGE)}function vt(T){_!==T&&(T?n.frontFace(n.CW):n.frontFace(n.CCW),_=T)}function Ut(T){T!==fm?(gt(n.CULL_FACE),T!==P&&(T===Od?n.cullFace(n.BACK):T===mm?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):rt(n.CULL_FACE),P=T}function ft(T){T!==U&&(z&&n.lineWidth(T),U=T)}function Pt(T,Y,W){T?(gt(n.POLYGON_OFFSET_FILL),(C!==Y||V!==W)&&(n.polygonOffset(Y,W),C=Y,V=W)):rt(n.POLYGON_OFFSET_FILL)}function ht(T){T?gt(n.SCISSOR_TEST):rt(n.SCISSOR_TEST)}function A(T){T===void 0&&(T=n.TEXTURE0+$-1),lt!==T&&(n.activeTexture(T),lt=T)}function y(T,Y,W){W===void 0&&(lt===null?W=n.TEXTURE0+$-1:W=lt);let st=nt[W];st===void 0&&(st={type:void 0,texture:void 0},nt[W]=st),(st.type!==T||st.texture!==Y)&&(lt!==W&&(n.activeTexture(W),lt=W),n.bindTexture(T,Y||It[T]),st.type=T,st.texture=Y)}function k(){let T=nt[lt];T!==void 0&&T.type!==void 0&&(n.bindTexture(T.type,null),T.type=void 0,T.texture=void 0)}function j(){try{n.compressedTexImage2D.apply(n,arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function Q(){try{n.compressedTexImage3D.apply(n,arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function J(){try{n.texSubImage2D.apply(n,arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function Rt(){try{n.texSubImage3D.apply(n,arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function Mt(){try{n.compressedTexSubImage2D.apply(n,arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function Ct(){try{n.compressedTexSubImage3D.apply(n,arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function qt(){try{n.texStorage2D.apply(n,arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function dt(){try{n.texStorage3D.apply(n,arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function _t(){try{n.texImage2D.apply(n,arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function Bt(){try{n.texImage3D.apply(n,arguments)}catch(T){console.error("THREE.WebGLState:",T)}}function Yt(T){Wt.equals(T)===!1&&(n.scissor(T.x,T.y,T.z,T.w),Wt.copy(T))}function B(T){Z.equals(T)===!1&&(n.viewport(T.x,T.y,T.z,T.w),Z.copy(T))}function N(T,Y){let W=h.get(Y);W===void 0&&(W=new WeakMap,h.set(Y,W));let st=W.get(T);st===void 0&&(st=n.getUniformBlockIndex(Y,T.name),W.set(T,st))}function H(T,Y){let st=h.get(Y).get(T);l.get(Y)!==st&&(n.uniformBlockBinding(Y,st,T.__bindingPointIndex),l.set(Y,st))}function it(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),o.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),c={},lt=null,nt={},u={},p=new WeakMap,d=[],g=null,x=!1,m=null,f=null,w=null,b=null,M=null,O=null,E=null,R=new Xt(0,0,0),I=0,v=!1,_=null,P=null,U=null,C=null,V=null,Wt.set(0,0,n.canvas.width,n.canvas.height),Z.set(0,0,n.canvas.width,n.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:gt,disable:rt,bindFramebuffer:pt,drawBuffers:ot,useProgram:xt,setBlending:L,setMaterial:At,setFlipSided:vt,setCullFace:Ut,setLineWidth:ft,setPolygonOffset:Pt,setScissorTest:ht,activeTexture:A,bindTexture:y,unbindTexture:k,compressedTexImage2D:j,compressedTexImage3D:Q,texImage2D:_t,texImage3D:Bt,updateUBOMapping:N,uniformBlockBinding:H,texStorage2D:qt,texStorage3D:dt,texSubImage2D:J,texSubImage3D:Rt,compressedTexSubImage2D:Mt,compressedTexSubImage3D:Ct,scissor:Yt,viewport:B,reset:it}}function Ou(n,t,e,i){let s=ry(i);switch(e){case tp:return n*t;case np:return n*t;case ip:return n*t*2;case sp:return n*t/s.components*s.byteLength;case dh:return n*t/s.components*s.byteLength;case rp:return n*t*2/s.components*s.byteLength;case uh:return n*t*2/s.components*s.byteLength;case ep:return n*t*3/s.components*s.byteLength;case bn:return n*t*4/s.components*s.byteLength;case ph:return n*t*4/s.components*s.byteLength;case No:case Uo:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case ko:case Oo:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case tc:case nc:return Math.max(n,16)*Math.max(t,8)/4;case Ql:case ec:return Math.max(n,8)*Math.max(t,8)/2;case ic:case sc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case rc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case oc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case ac:return Math.floor((n+4)/5)*Math.floor((t+3)/4)*16;case lc:return Math.floor((n+4)/5)*Math.floor((t+4)/5)*16;case cc:return Math.floor((n+5)/6)*Math.floor((t+4)/5)*16;case hc:return Math.floor((n+5)/6)*Math.floor((t+5)/6)*16;case dc:return Math.floor((n+7)/8)*Math.floor((t+4)/5)*16;case uc:return Math.floor((n+7)/8)*Math.floor((t+5)/6)*16;case pc:return Math.floor((n+7)/8)*Math.floor((t+7)/8)*16;case fc:return Math.floor((n+9)/10)*Math.floor((t+4)/5)*16;case mc:return Math.floor((n+9)/10)*Math.floor((t+5)/6)*16;case gc:return Math.floor((n+9)/10)*Math.floor((t+7)/8)*16;case xc:return Math.floor((n+9)/10)*Math.floor((t+9)/10)*16;case _c:return Math.floor((n+11)/12)*Math.floor((t+9)/10)*16;case vc:return Math.floor((n+11)/12)*Math.floor((t+11)/12)*16;case Fo:case yc:case bc:return Math.ceil(n/4)*Math.ceil(t/4)*16;case op:case Mc:return Math.ceil(n/4)*Math.ceil(t/4)*8;case wc:case Sc:return Math.ceil(n/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function ry(n){switch(n){case jn:case Ku:return{byteLength:1,components:1};case Rr:case Ju:case Or:return{byteLength:2,components:1};case ch:case hh:return{byteLength:2,components:4};case qi:case lh:case Xn:return{byteLength:4,components:1};case Qu:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${n}.`)}function oy(n,t,e,i,s,r,o){let a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),h=new Nt,c=new WeakMap,u,p=new WeakMap,d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(A,y){return d?new OffscreenCanvas(A,y):Ho("canvas")}function x(A,y,k){let j=1,Q=ht(A);if((Q.width>k||Q.height>k)&&(j=k/Math.max(Q.width,Q.height)),j<1)if(typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&A instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&A instanceof ImageBitmap||typeof VideoFrame<"u"&&A instanceof VideoFrame){let J=Math.floor(j*Q.width),Rt=Math.floor(j*Q.height);u===void 0&&(u=g(J,Rt));let Mt=y?g(J,Rt):u;return Mt.width=J,Mt.height=Rt,Mt.getContext("2d").drawImage(A,0,0,J,Rt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+Q.width+"x"+Q.height+") to ("+J+"x"+Rt+")."),Mt}else return"data"in A&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+Q.width+"x"+Q.height+")."),A;return A}function m(A){return A.generateMipmaps}function f(A){n.generateMipmap(A)}function w(A){return A.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:A.isWebGL3DRenderTarget?n.TEXTURE_3D:A.isWebGLArrayRenderTarget||A.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function b(A,y,k,j,Q=!1){if(A!==null){if(n[A]!==void 0)return n[A];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+A+"'")}let J=y;if(y===n.RED&&(k===n.FLOAT&&(J=n.R32F),k===n.HALF_FLOAT&&(J=n.R16F),k===n.UNSIGNED_BYTE&&(J=n.R8)),y===n.RED_INTEGER&&(k===n.UNSIGNED_BYTE&&(J=n.R8UI),k===n.UNSIGNED_SHORT&&(J=n.R16UI),k===n.UNSIGNED_INT&&(J=n.R32UI),k===n.BYTE&&(J=n.R8I),k===n.SHORT&&(J=n.R16I),k===n.INT&&(J=n.R32I)),y===n.RG&&(k===n.FLOAT&&(J=n.RG32F),k===n.HALF_FLOAT&&(J=n.RG16F),k===n.UNSIGNED_BYTE&&(J=n.RG8)),y===n.RG_INTEGER&&(k===n.UNSIGNED_BYTE&&(J=n.RG8UI),k===n.UNSIGNED_SHORT&&(J=n.RG16UI),k===n.UNSIGNED_INT&&(J=n.RG32UI),k===n.BYTE&&(J=n.RG8I),k===n.SHORT&&(J=n.RG16I),k===n.INT&&(J=n.RG32I)),y===n.RGB_INTEGER&&(k===n.UNSIGNED_BYTE&&(J=n.RGB8UI),k===n.UNSIGNED_SHORT&&(J=n.RGB16UI),k===n.UNSIGNED_INT&&(J=n.RGB32UI),k===n.BYTE&&(J=n.RGB8I),k===n.SHORT&&(J=n.RGB16I),k===n.INT&&(J=n.RGB32I)),y===n.RGBA_INTEGER&&(k===n.UNSIGNED_BYTE&&(J=n.RGBA8UI),k===n.UNSIGNED_SHORT&&(J=n.RGBA16UI),k===n.UNSIGNED_INT&&(J=n.RGBA32UI),k===n.BYTE&&(J=n.RGBA8I),k===n.SHORT&&(J=n.RGBA16I),k===n.INT&&(J=n.RGBA32I)),y===n.RGB&&k===n.UNSIGNED_INT_5_9_9_9_REV&&(J=n.RGB9_E5),y===n.RGBA){let Rt=Q?ua:ie.getTransfer(j);k===n.FLOAT&&(J=n.RGBA32F),k===n.HALF_FLOAT&&(J=n.RGBA16F),k===n.UNSIGNED_BYTE&&(J=Rt===ae?n.SRGB8_ALPHA8:n.RGBA8),k===n.UNSIGNED_SHORT_4_4_4_4&&(J=n.RGBA4),k===n.UNSIGNED_SHORT_5_5_5_1&&(J=n.RGB5_A1)}return(J===n.R16F||J===n.R32F||J===n.RG16F||J===n.RG32F||J===n.RGBA16F||J===n.RGBA32F)&&t.get("EXT_color_buffer_float"),J}function M(A,y){let k;return A?y===null||y===qi||y===Bs?k=n.DEPTH24_STENCIL8:y===Xn?k=n.DEPTH32F_STENCIL8:y===Rr&&(k=n.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):y===null||y===qi||y===Bs?k=n.DEPTH_COMPONENT24:y===Xn?k=n.DEPTH_COMPONENT32F:y===Rr&&(k=n.DEPTH_COMPONENT16),k}function O(A,y){return m(A)===!0||A.isFramebufferTexture&&A.minFilter!==Mn&&A.minFilter!==Ln?Math.log2(Math.max(y.width,y.height))+1:A.mipmaps!==void 0&&A.mipmaps.length>0?A.mipmaps.length:A.isCompressedTexture&&Array.isArray(A.image)?y.mipmaps.length:1}function E(A){let y=A.target;y.removeEventListener("dispose",E),I(y),y.isVideoTexture&&c.delete(y)}function R(A){let y=A.target;y.removeEventListener("dispose",R),_(y)}function I(A){let y=i.get(A);if(y.__webglInit===void 0)return;let k=A.source,j=p.get(k);if(j){let Q=j[y.__cacheKey];Q.usedTimes--,Q.usedTimes===0&&v(A),Object.keys(j).length===0&&p.delete(k)}i.remove(A)}function v(A){let y=i.get(A);n.deleteTexture(y.__webglTexture);let k=A.source,j=p.get(k);delete j[y.__cacheKey],o.memory.textures--}function _(A){let y=i.get(A);if(A.depthTexture&&(A.depthTexture.dispose(),i.remove(A.depthTexture)),A.isWebGLCubeRenderTarget)for(let j=0;j<6;j++){if(Array.isArray(y.__webglFramebuffer[j]))for(let Q=0;Q<y.__webglFramebuffer[j].length;Q++)n.deleteFramebuffer(y.__webglFramebuffer[j][Q]);else n.deleteFramebuffer(y.__webglFramebuffer[j]);y.__webglDepthbuffer&&n.deleteRenderbuffer(y.__webglDepthbuffer[j])}else{if(Array.isArray(y.__webglFramebuffer))for(let j=0;j<y.__webglFramebuffer.length;j++)n.deleteFramebuffer(y.__webglFramebuffer[j]);else n.deleteFramebuffer(y.__webglFramebuffer);if(y.__webglDepthbuffer&&n.deleteRenderbuffer(y.__webglDepthbuffer),y.__webglMultisampledFramebuffer&&n.deleteFramebuffer(y.__webglMultisampledFramebuffer),y.__webglColorRenderbuffer)for(let j=0;j<y.__webglColorRenderbuffer.length;j++)y.__webglColorRenderbuffer[j]&&n.deleteRenderbuffer(y.__webglColorRenderbuffer[j]);y.__webglDepthRenderbuffer&&n.deleteRenderbuffer(y.__webglDepthRenderbuffer)}let k=A.textures;for(let j=0,Q=k.length;j<Q;j++){let J=i.get(k[j]);J.__webglTexture&&(n.deleteTexture(J.__webglTexture),o.memory.textures--),i.remove(k[j])}i.remove(A)}let P=0;function U(){P=0}function C(){let A=P;return A>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+A+" texture units while this GPU supports only "+s.maxTextures),P+=1,A}function V(A){let y=[];return y.push(A.wrapS),y.push(A.wrapT),y.push(A.wrapR||0),y.push(A.magFilter),y.push(A.minFilter),y.push(A.anisotropy),y.push(A.internalFormat),y.push(A.format),y.push(A.type),y.push(A.generateMipmaps),y.push(A.premultiplyAlpha),y.push(A.flipY),y.push(A.unpackAlignment),y.push(A.colorSpace),y.join()}function $(A,y){let k=i.get(A);if(A.isVideoTexture&&ft(A),A.isRenderTargetTexture===!1&&A.version>0&&k.__version!==A.version){let j=A.image;if(j===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(j.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Z(k,A,y);return}}e.bindTexture(n.TEXTURE_2D,k.__webglTexture,n.TEXTURE0+y)}function z(A,y){let k=i.get(A);if(A.version>0&&k.__version!==A.version){Z(k,A,y);return}e.bindTexture(n.TEXTURE_2D_ARRAY,k.__webglTexture,n.TEXTURE0+y)}function K(A,y){let k=i.get(A);if(A.version>0&&k.__version!==A.version){Z(k,A,y);return}e.bindTexture(n.TEXTURE_3D,k.__webglTexture,n.TEXTURE0+y)}function G(A,y){let k=i.get(A);if(A.version>0&&k.__version!==A.version){ut(k,A,y);return}e.bindTexture(n.TEXTURE_CUBE_MAP,k.__webglTexture,n.TEXTURE0+y)}let lt={[Kl]:n.REPEAT,[Wi]:n.CLAMP_TO_EDGE,[Jl]:n.MIRRORED_REPEAT},nt={[Mn]:n.NEAREST,[Gm]:n.NEAREST_MIPMAP_NEAREST,[ro]:n.NEAREST_MIPMAP_LINEAR,[Ln]:n.LINEAR,[ol]:n.LINEAR_MIPMAP_NEAREST,[Xi]:n.LINEAR_MIPMAP_LINEAR},mt={[Ym]:n.NEVER,[tg]:n.ALWAYS,[Zm]:n.LESS,[lp]:n.LEQUAL,[jm]:n.EQUAL,[Qm]:n.GEQUAL,[Km]:n.GREATER,[Jm]:n.NOTEQUAL};function Ot(A,y){if(y.type===Xn&&t.has("OES_texture_float_linear")===!1&&(y.magFilter===Ln||y.magFilter===ol||y.magFilter===ro||y.magFilter===Xi||y.minFilter===Ln||y.minFilter===ol||y.minFilter===ro||y.minFilter===Xi)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(A,n.TEXTURE_WRAP_S,lt[y.wrapS]),n.texParameteri(A,n.TEXTURE_WRAP_T,lt[y.wrapT]),(A===n.TEXTURE_3D||A===n.TEXTURE_2D_ARRAY)&&n.texParameteri(A,n.TEXTURE_WRAP_R,lt[y.wrapR]),n.texParameteri(A,n.TEXTURE_MAG_FILTER,nt[y.magFilter]),n.texParameteri(A,n.TEXTURE_MIN_FILTER,nt[y.minFilter]),y.compareFunction&&(n.texParameteri(A,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(A,n.TEXTURE_COMPARE_FUNC,mt[y.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(y.magFilter===Mn||y.minFilter!==ro&&y.minFilter!==Xi||y.type===Xn&&t.has("OES_texture_float_linear")===!1)return;if(y.anisotropy>1||i.get(y).__currentAnisotropy){let k=t.get("EXT_texture_filter_anisotropic");n.texParameterf(A,k.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(y.anisotropy,s.getMaxAnisotropy())),i.get(y).__currentAnisotropy=y.anisotropy}}}function Wt(A,y){let k=!1;A.__webglInit===void 0&&(A.__webglInit=!0,y.addEventListener("dispose",E));let j=y.source,Q=p.get(j);Q===void 0&&(Q={},p.set(j,Q));let J=V(y);if(J!==A.__cacheKey){Q[J]===void 0&&(Q[J]={texture:n.createTexture(),usedTimes:0},o.memory.textures++,k=!0),Q[J].usedTimes++;let Rt=Q[A.__cacheKey];Rt!==void 0&&(Q[A.__cacheKey].usedTimes--,Rt.usedTimes===0&&v(y)),A.__cacheKey=J,A.__webglTexture=Q[J].texture}return k}function Z(A,y,k){let j=n.TEXTURE_2D;(y.isDataArrayTexture||y.isCompressedArrayTexture)&&(j=n.TEXTURE_2D_ARRAY),y.isData3DTexture&&(j=n.TEXTURE_3D);let Q=Wt(A,y),J=y.source;e.bindTexture(j,A.__webglTexture,n.TEXTURE0+k);let Rt=i.get(J);if(J.version!==Rt.__version||Q===!0){e.activeTexture(n.TEXTURE0+k);let Mt=ie.getPrimaries(ie.workingColorSpace),Ct=y.colorSpace===gi?null:ie.getPrimaries(y.colorSpace),qt=y.colorSpace===gi||Mt===Ct?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,y.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,y.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,qt);let dt=x(y.image,!1,s.maxTextureSize);dt=Pt(y,dt);let _t=r.convert(y.format,y.colorSpace),Bt=r.convert(y.type),Yt=b(y.internalFormat,_t,Bt,y.colorSpace,y.isVideoTexture);Ot(j,y);let B,N=y.mipmaps,H=y.isVideoTexture!==!0,it=Rt.__version===void 0||Q===!0,T=J.dataReady,Y=O(y,dt);if(y.isDepthTexture)Yt=M(y.format===zs,y.type),it&&(H?e.texStorage2D(n.TEXTURE_2D,1,Yt,dt.width,dt.height):e.texImage2D(n.TEXTURE_2D,0,Yt,dt.width,dt.height,0,_t,Bt,null));else if(y.isDataTexture)if(N.length>0){H&&it&&e.texStorage2D(n.TEXTURE_2D,Y,Yt,N[0].width,N[0].height);for(let W=0,st=N.length;W<st;W++)B=N[W],H?T&&e.texSubImage2D(n.TEXTURE_2D,W,0,0,B.width,B.height,_t,Bt,B.data):e.texImage2D(n.TEXTURE_2D,W,Yt,B.width,B.height,0,_t,Bt,B.data);y.generateMipmaps=!1}else H?(it&&e.texStorage2D(n.TEXTURE_2D,Y,Yt,dt.width,dt.height),T&&e.texSubImage2D(n.TEXTURE_2D,0,0,0,dt.width,dt.height,_t,Bt,dt.data)):e.texImage2D(n.TEXTURE_2D,0,Yt,dt.width,dt.height,0,_t,Bt,dt.data);else if(y.isCompressedTexture)if(y.isCompressedArrayTexture){H&&it&&e.texStorage3D(n.TEXTURE_2D_ARRAY,Y,Yt,N[0].width,N[0].height,dt.depth);for(let W=0,st=N.length;W<st;W++)if(B=N[W],y.format!==bn)if(_t!==null)if(H){if(T)if(y.layerUpdates.size>0){let yt=Ou(B.width,B.height,y.format,y.type);for(let at of y.layerUpdates){let Dt=B.data.subarray(at*yt/B.data.BYTES_PER_ELEMENT,(at+1)*yt/B.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,W,0,0,at,B.width,B.height,1,_t,Dt)}y.clearLayerUpdates()}else e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,W,0,0,0,B.width,B.height,dt.depth,_t,B.data)}else e.compressedTexImage3D(n.TEXTURE_2D_ARRAY,W,Yt,B.width,B.height,dt.depth,0,B.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else H?T&&e.texSubImage3D(n.TEXTURE_2D_ARRAY,W,0,0,0,B.width,B.height,dt.depth,_t,Bt,B.data):e.texImage3D(n.TEXTURE_2D_ARRAY,W,Yt,B.width,B.height,dt.depth,0,_t,Bt,B.data)}else{H&&it&&e.texStorage2D(n.TEXTURE_2D,Y,Yt,N[0].width,N[0].height);for(let W=0,st=N.length;W<st;W++)B=N[W],y.format!==bn?_t!==null?H?T&&e.compressedTexSubImage2D(n.TEXTURE_2D,W,0,0,B.width,B.height,_t,B.data):e.compressedTexImage2D(n.TEXTURE_2D,W,Yt,B.width,B.height,0,B.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):H?T&&e.texSubImage2D(n.TEXTURE_2D,W,0,0,B.width,B.height,_t,Bt,B.data):e.texImage2D(n.TEXTURE_2D,W,Yt,B.width,B.height,0,_t,Bt,B.data)}else if(y.isDataArrayTexture)if(H){if(it&&e.texStorage3D(n.TEXTURE_2D_ARRAY,Y,Yt,dt.width,dt.height,dt.depth),T)if(y.layerUpdates.size>0){let W=Ou(dt.width,dt.height,y.format,y.type);for(let st of y.layerUpdates){let yt=dt.data.subarray(st*W/dt.data.BYTES_PER_ELEMENT,(st+1)*W/dt.data.BYTES_PER_ELEMENT);e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,st,dt.width,dt.height,1,_t,Bt,yt)}y.clearLayerUpdates()}else e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,dt.width,dt.height,dt.depth,_t,Bt,dt.data)}else e.texImage3D(n.TEXTURE_2D_ARRAY,0,Yt,dt.width,dt.height,dt.depth,0,_t,Bt,dt.data);else if(y.isData3DTexture)H?(it&&e.texStorage3D(n.TEXTURE_3D,Y,Yt,dt.width,dt.height,dt.depth),T&&e.texSubImage3D(n.TEXTURE_3D,0,0,0,0,dt.width,dt.height,dt.depth,_t,Bt,dt.data)):e.texImage3D(n.TEXTURE_3D,0,Yt,dt.width,dt.height,dt.depth,0,_t,Bt,dt.data);else if(y.isFramebufferTexture){if(it)if(H)e.texStorage2D(n.TEXTURE_2D,Y,Yt,dt.width,dt.height);else{let W=dt.width,st=dt.height;for(let yt=0;yt<Y;yt++)e.texImage2D(n.TEXTURE_2D,yt,Yt,W,st,0,_t,Bt,null),W>>=1,st>>=1}}else if(N.length>0){if(H&&it){let W=ht(N[0]);e.texStorage2D(n.TEXTURE_2D,Y,Yt,W.width,W.height)}for(let W=0,st=N.length;W<st;W++)B=N[W],H?T&&e.texSubImage2D(n.TEXTURE_2D,W,0,0,_t,Bt,B):e.texImage2D(n.TEXTURE_2D,W,Yt,_t,Bt,B);y.generateMipmaps=!1}else if(H){if(it){let W=ht(dt);e.texStorage2D(n.TEXTURE_2D,Y,Yt,W.width,W.height)}T&&e.texSubImage2D(n.TEXTURE_2D,0,0,0,_t,Bt,dt)}else e.texImage2D(n.TEXTURE_2D,0,Yt,_t,Bt,dt);m(y)&&f(j),Rt.__version=J.version,y.onUpdate&&y.onUpdate(y)}A.__version=y.version}function ut(A,y,k){if(y.image.length!==6)return;let j=Wt(A,y),Q=y.source;e.bindTexture(n.TEXTURE_CUBE_MAP,A.__webglTexture,n.TEXTURE0+k);let J=i.get(Q);if(Q.version!==J.__version||j===!0){e.activeTexture(n.TEXTURE0+k);let Rt=ie.getPrimaries(ie.workingColorSpace),Mt=y.colorSpace===gi?null:ie.getPrimaries(y.colorSpace),Ct=y.colorSpace===gi||Rt===Mt?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,y.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,y.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ct);let qt=y.isCompressedTexture||y.image[0].isCompressedTexture,dt=y.image[0]&&y.image[0].isDataTexture,_t=[];for(let st=0;st<6;st++)!qt&&!dt?_t[st]=x(y.image[st],!0,s.maxCubemapSize):_t[st]=dt?y.image[st].image:y.image[st],_t[st]=Pt(y,_t[st]);let Bt=_t[0],Yt=r.convert(y.format,y.colorSpace),B=r.convert(y.type),N=b(y.internalFormat,Yt,B,y.colorSpace),H=y.isVideoTexture!==!0,it=J.__version===void 0||j===!0,T=Q.dataReady,Y=O(y,Bt);Ot(n.TEXTURE_CUBE_MAP,y);let W;if(qt){H&&it&&e.texStorage2D(n.TEXTURE_CUBE_MAP,Y,N,Bt.width,Bt.height);for(let st=0;st<6;st++){W=_t[st].mipmaps;for(let yt=0;yt<W.length;yt++){let at=W[yt];y.format!==bn?Yt!==null?H?T&&e.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,yt,0,0,at.width,at.height,Yt,at.data):e.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,yt,N,at.width,at.height,0,at.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):H?T&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,yt,0,0,at.width,at.height,Yt,B,at.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,yt,N,at.width,at.height,0,Yt,B,at.data)}}}else{if(W=y.mipmaps,H&&it){W.length>0&&Y++;let st=ht(_t[0]);e.texStorage2D(n.TEXTURE_CUBE_MAP,Y,N,st.width,st.height)}for(let st=0;st<6;st++)if(dt){H?T&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,0,0,0,_t[st].width,_t[st].height,Yt,B,_t[st].data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,0,N,_t[st].width,_t[st].height,0,Yt,B,_t[st].data);for(let yt=0;yt<W.length;yt++){let Dt=W[yt].image[st].image;H?T&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,yt+1,0,0,Dt.width,Dt.height,Yt,B,Dt.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,yt+1,N,Dt.width,Dt.height,0,Yt,B,Dt.data)}}else{H?T&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,0,0,0,Yt,B,_t[st]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,0,N,Yt,B,_t[st]);for(let yt=0;yt<W.length;yt++){let at=W[yt];H?T&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,yt+1,0,0,Yt,B,at.image[st]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+st,yt+1,N,Yt,B,at.image[st])}}}m(y)&&f(n.TEXTURE_CUBE_MAP),J.__version=Q.version,y.onUpdate&&y.onUpdate(y)}A.__version=y.version}function It(A,y,k,j,Q,J){let Rt=r.convert(k.format,k.colorSpace),Mt=r.convert(k.type),Ct=b(k.internalFormat,Rt,Mt,k.colorSpace),qt=i.get(y),dt=i.get(k);if(dt.__renderTarget=y,!qt.__hasExternalTextures){let _t=Math.max(1,y.width>>J),Bt=Math.max(1,y.height>>J);Q===n.TEXTURE_3D||Q===n.TEXTURE_2D_ARRAY?e.texImage3D(Q,J,Ct,_t,Bt,y.depth,0,Rt,Mt,null):e.texImage2D(Q,J,Ct,_t,Bt,0,Rt,Mt,null)}e.bindFramebuffer(n.FRAMEBUFFER,A),Ut(y)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,j,Q,dt.__webglTexture,0,vt(y)):(Q===n.TEXTURE_2D||Q>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&Q<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,j,Q,dt.__webglTexture,J),e.bindFramebuffer(n.FRAMEBUFFER,null)}function gt(A,y,k){if(n.bindRenderbuffer(n.RENDERBUFFER,A),y.depthBuffer){let j=y.depthTexture,Q=j&&j.isDepthTexture?j.type:null,J=M(y.stencilBuffer,Q),Rt=y.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Mt=vt(y);Ut(y)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,Mt,J,y.width,y.height):k?n.renderbufferStorageMultisample(n.RENDERBUFFER,Mt,J,y.width,y.height):n.renderbufferStorage(n.RENDERBUFFER,J,y.width,y.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,Rt,n.RENDERBUFFER,A)}else{let j=y.textures;for(let Q=0;Q<j.length;Q++){let J=j[Q],Rt=r.convert(J.format,J.colorSpace),Mt=r.convert(J.type),Ct=b(J.internalFormat,Rt,Mt,J.colorSpace),qt=vt(y);k&&Ut(y)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,qt,Ct,y.width,y.height):Ut(y)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,qt,Ct,y.width,y.height):n.renderbufferStorage(n.RENDERBUFFER,Ct,y.width,y.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function rt(A,y){if(y&&y.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(n.FRAMEBUFFER,A),!(y.depthTexture&&y.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let j=i.get(y.depthTexture);j.__renderTarget=y,(!j.__webglTexture||y.depthTexture.image.width!==y.width||y.depthTexture.image.height!==y.height)&&(y.depthTexture.image.width=y.width,y.depthTexture.image.height=y.height,y.depthTexture.needsUpdate=!0),$(y.depthTexture,0);let Q=j.__webglTexture,J=vt(y);if(y.depthTexture.format===Ls)Ut(y)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,Q,0,J):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,Q,0);else if(y.depthTexture.format===zs)Ut(y)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,Q,0,J):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,Q,0);else throw new Error("Unknown depthTexture format")}function pt(A){let y=i.get(A),k=A.isWebGLCubeRenderTarget===!0;if(y.__boundDepthTexture!==A.depthTexture){let j=A.depthTexture;if(y.__depthDisposeCallback&&y.__depthDisposeCallback(),j){let Q=()=>{delete y.__boundDepthTexture,delete y.__depthDisposeCallback,j.removeEventListener("dispose",Q)};j.addEventListener("dispose",Q),y.__depthDisposeCallback=Q}y.__boundDepthTexture=j}if(A.depthTexture&&!y.__autoAllocateDepthBuffer){if(k)throw new Error("target.depthTexture not supported in Cube render targets");rt(y.__webglFramebuffer,A)}else if(k){y.__webglDepthbuffer=[];for(let j=0;j<6;j++)if(e.bindFramebuffer(n.FRAMEBUFFER,y.__webglFramebuffer[j]),y.__webglDepthbuffer[j]===void 0)y.__webglDepthbuffer[j]=n.createRenderbuffer(),gt(y.__webglDepthbuffer[j],A,!1);else{let Q=A.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,J=y.__webglDepthbuffer[j];n.bindRenderbuffer(n.RENDERBUFFER,J),n.framebufferRenderbuffer(n.FRAMEBUFFER,Q,n.RENDERBUFFER,J)}}else if(e.bindFramebuffer(n.FRAMEBUFFER,y.__webglFramebuffer),y.__webglDepthbuffer===void 0)y.__webglDepthbuffer=n.createRenderbuffer(),gt(y.__webglDepthbuffer,A,!1);else{let j=A.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Q=y.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,Q),n.framebufferRenderbuffer(n.FRAMEBUFFER,j,n.RENDERBUFFER,Q)}e.bindFramebuffer(n.FRAMEBUFFER,null)}function ot(A,y,k){let j=i.get(A);y!==void 0&&It(j.__webglFramebuffer,A,A.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),k!==void 0&&pt(A)}function xt(A){let y=A.texture,k=i.get(A),j=i.get(y);A.addEventListener("dispose",R);let Q=A.textures,J=A.isWebGLCubeRenderTarget===!0,Rt=Q.length>1;if(Rt||(j.__webglTexture===void 0&&(j.__webglTexture=n.createTexture()),j.__version=y.version,o.memory.textures++),J){k.__webglFramebuffer=[];for(let Mt=0;Mt<6;Mt++)if(y.mipmaps&&y.mipmaps.length>0){k.__webglFramebuffer[Mt]=[];for(let Ct=0;Ct<y.mipmaps.length;Ct++)k.__webglFramebuffer[Mt][Ct]=n.createFramebuffer()}else k.__webglFramebuffer[Mt]=n.createFramebuffer()}else{if(y.mipmaps&&y.mipmaps.length>0){k.__webglFramebuffer=[];for(let Mt=0;Mt<y.mipmaps.length;Mt++)k.__webglFramebuffer[Mt]=n.createFramebuffer()}else k.__webglFramebuffer=n.createFramebuffer();if(Rt)for(let Mt=0,Ct=Q.length;Mt<Ct;Mt++){let qt=i.get(Q[Mt]);qt.__webglTexture===void 0&&(qt.__webglTexture=n.createTexture(),o.memory.textures++)}if(A.samples>0&&Ut(A)===!1){k.__webglMultisampledFramebuffer=n.createFramebuffer(),k.__webglColorRenderbuffer=[],e.bindFramebuffer(n.FRAMEBUFFER,k.__webglMultisampledFramebuffer);for(let Mt=0;Mt<Q.length;Mt++){let Ct=Q[Mt];k.__webglColorRenderbuffer[Mt]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,k.__webglColorRenderbuffer[Mt]);let qt=r.convert(Ct.format,Ct.colorSpace),dt=r.convert(Ct.type),_t=b(Ct.internalFormat,qt,dt,Ct.colorSpace,A.isXRRenderTarget===!0),Bt=vt(A);n.renderbufferStorageMultisample(n.RENDERBUFFER,Bt,_t,A.width,A.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Mt,n.RENDERBUFFER,k.__webglColorRenderbuffer[Mt])}n.bindRenderbuffer(n.RENDERBUFFER,null),A.depthBuffer&&(k.__webglDepthRenderbuffer=n.createRenderbuffer(),gt(k.__webglDepthRenderbuffer,A,!0)),e.bindFramebuffer(n.FRAMEBUFFER,null)}}if(J){e.bindTexture(n.TEXTURE_CUBE_MAP,j.__webglTexture),Ot(n.TEXTURE_CUBE_MAP,y);for(let Mt=0;Mt<6;Mt++)if(y.mipmaps&&y.mipmaps.length>0)for(let Ct=0;Ct<y.mipmaps.length;Ct++)It(k.__webglFramebuffer[Mt][Ct],A,y,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+Mt,Ct);else It(k.__webglFramebuffer[Mt],A,y,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+Mt,0);m(y)&&f(n.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Rt){for(let Mt=0,Ct=Q.length;Mt<Ct;Mt++){let qt=Q[Mt],dt=i.get(qt);e.bindTexture(n.TEXTURE_2D,dt.__webglTexture),Ot(n.TEXTURE_2D,qt),It(k.__webglFramebuffer,A,qt,n.COLOR_ATTACHMENT0+Mt,n.TEXTURE_2D,0),m(qt)&&f(n.TEXTURE_2D)}e.unbindTexture()}else{let Mt=n.TEXTURE_2D;if((A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(Mt=A.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),e.bindTexture(Mt,j.__webglTexture),Ot(Mt,y),y.mipmaps&&y.mipmaps.length>0)for(let Ct=0;Ct<y.mipmaps.length;Ct++)It(k.__webglFramebuffer[Ct],A,y,n.COLOR_ATTACHMENT0,Mt,Ct);else It(k.__webglFramebuffer,A,y,n.COLOR_ATTACHMENT0,Mt,0);m(y)&&f(Mt),e.unbindTexture()}A.depthBuffer&&pt(A)}function ct(A){let y=A.textures;for(let k=0,j=y.length;k<j;k++){let Q=y[k];if(m(Q)){let J=w(A),Rt=i.get(Q).__webglTexture;e.bindTexture(J,Rt),f(J),e.unbindTexture()}}}let Tt=[],L=[];function At(A){if(A.samples>0){if(Ut(A)===!1){let y=A.textures,k=A.width,j=A.height,Q=n.COLOR_BUFFER_BIT,J=A.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Rt=i.get(A),Mt=y.length>1;if(Mt)for(let Ct=0;Ct<y.length;Ct++)e.bindFramebuffer(n.FRAMEBUFFER,Rt.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Ct,n.RENDERBUFFER,null),e.bindFramebuffer(n.FRAMEBUFFER,Rt.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+Ct,n.TEXTURE_2D,null,0);e.bindFramebuffer(n.READ_FRAMEBUFFER,Rt.__webglMultisampledFramebuffer),e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Rt.__webglFramebuffer);for(let Ct=0;Ct<y.length;Ct++){if(A.resolveDepthBuffer&&(A.depthBuffer&&(Q|=n.DEPTH_BUFFER_BIT),A.stencilBuffer&&A.resolveStencilBuffer&&(Q|=n.STENCIL_BUFFER_BIT)),Mt){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,Rt.__webglColorRenderbuffer[Ct]);let qt=i.get(y[Ct]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,qt,0)}n.blitFramebuffer(0,0,k,j,0,0,k,j,Q,n.NEAREST),l===!0&&(Tt.length=0,L.length=0,Tt.push(n.COLOR_ATTACHMENT0+Ct),A.depthBuffer&&A.resolveDepthBuffer===!1&&(Tt.push(J),L.push(J),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,L)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,Tt))}if(e.bindFramebuffer(n.READ_FRAMEBUFFER,null),e.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),Mt)for(let Ct=0;Ct<y.length;Ct++){e.bindFramebuffer(n.FRAMEBUFFER,Rt.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Ct,n.RENDERBUFFER,Rt.__webglColorRenderbuffer[Ct]);let qt=i.get(y[Ct]).__webglTexture;e.bindFramebuffer(n.FRAMEBUFFER,Rt.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+Ct,n.TEXTURE_2D,qt,0)}e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Rt.__webglMultisampledFramebuffer)}else if(A.depthBuffer&&A.resolveDepthBuffer===!1&&l){let y=A.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[y])}}}function vt(A){return Math.min(s.maxSamples,A.samples)}function Ut(A){let y=i.get(A);return A.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&y.__useRenderToTexture!==!1}function ft(A){let y=o.render.frame;c.get(A)!==y&&(c.set(A,y),A.update())}function Pt(A,y){let k=A.colorSpace,j=A.format,Q=A.type;return A.isCompressedTexture===!0||A.isVideoTexture===!0||k!==qs&&k!==gi&&(ie.getTransfer(k)===ae?(j!==bn||Q!==jn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",k)),y}function ht(A){return typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement?(h.width=A.naturalWidth||A.width,h.height=A.naturalHeight||A.height):typeof VideoFrame<"u"&&A instanceof VideoFrame?(h.width=A.displayWidth,h.height=A.displayHeight):(h.width=A.width,h.height=A.height),h}this.allocateTextureUnit=C,this.resetTextureUnits=U,this.setTexture2D=$,this.setTexture2DArray=z,this.setTexture3D=K,this.setTextureCube=G,this.rebindTextures=ot,this.setupRenderTarget=xt,this.updateRenderTargetMipmap=ct,this.updateMultisampleRenderTarget=At,this.setupDepthRenderbuffer=pt,this.setupFrameBufferTexture=It,this.useMultisampledRTT=Ut}function ay(n,t){function e(i,s=gi){let r,o=ie.getTransfer(s);if(i===jn)return n.UNSIGNED_BYTE;if(i===ch)return n.UNSIGNED_SHORT_4_4_4_4;if(i===hh)return n.UNSIGNED_SHORT_5_5_5_1;if(i===Qu)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===Ku)return n.BYTE;if(i===Ju)return n.SHORT;if(i===Rr)return n.UNSIGNED_SHORT;if(i===lh)return n.INT;if(i===qi)return n.UNSIGNED_INT;if(i===Xn)return n.FLOAT;if(i===Or)return n.HALF_FLOAT;if(i===tp)return n.ALPHA;if(i===ep)return n.RGB;if(i===bn)return n.RGBA;if(i===np)return n.LUMINANCE;if(i===ip)return n.LUMINANCE_ALPHA;if(i===Ls)return n.DEPTH_COMPONENT;if(i===zs)return n.DEPTH_STENCIL;if(i===sp)return n.RED;if(i===dh)return n.RED_INTEGER;if(i===rp)return n.RG;if(i===uh)return n.RG_INTEGER;if(i===ph)return n.RGBA_INTEGER;if(i===No||i===Uo||i===ko||i===Oo)if(o===ae)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===No)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Uo)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===ko)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Oo)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===No)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Uo)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===ko)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Oo)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===Ql||i===tc||i===ec||i===nc)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===Ql)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===tc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===ec)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===nc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===ic||i===sc||i===rc)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(i===ic||i===sc)return o===ae?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===rc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===oc||i===ac||i===lc||i===cc||i===hc||i===dc||i===uc||i===pc||i===fc||i===mc||i===gc||i===xc||i===_c||i===vc)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(i===oc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===ac)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===lc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===cc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===hc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===dc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===uc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===pc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===fc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===mc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===gc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===xc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===_c)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===vc)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===Fo||i===yc||i===bc)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(i===Fo)return o===ae?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===yc)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===bc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===op||i===Mc||i===wc||i===Sc)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(i===Fo)return r.COMPRESSED_RED_RGTC1_EXT;if(i===Mc)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===wc)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Sc)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Bs?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:e}}function uy(n,t){function e(m,f){m.matrixAutoUpdate===!0&&m.updateMatrix(),f.value.copy(m.matrix)}function i(m,f){f.color.getRGB(m.fogColor.value,up(n)),f.isFog?(m.fogNear.value=f.near,m.fogFar.value=f.far):f.isFogExp2&&(m.fogDensity.value=f.density)}function s(m,f,w,b,M){f.isMeshBasicMaterial||f.isMeshLambertMaterial?r(m,f):f.isMeshToonMaterial?(r(m,f),u(m,f)):f.isMeshPhongMaterial?(r(m,f),c(m,f)):f.isMeshStandardMaterial?(r(m,f),p(m,f),f.isMeshPhysicalMaterial&&d(m,f,M)):f.isMeshMatcapMaterial?(r(m,f),g(m,f)):f.isMeshDepthMaterial?r(m,f):f.isMeshDistanceMaterial?(r(m,f),x(m,f)):f.isMeshNormalMaterial?r(m,f):f.isLineBasicMaterial?(o(m,f),f.isLineDashedMaterial&&a(m,f)):f.isPointsMaterial?l(m,f,w,b):f.isSpriteMaterial?h(m,f):f.isShadowMaterial?(m.color.value.copy(f.color),m.opacity.value=f.opacity):f.isShaderMaterial&&(f.uniformsNeedUpdate=!1)}function r(m,f){m.opacity.value=f.opacity,f.color&&m.diffuse.value.copy(f.color),f.emissive&&m.emissive.value.copy(f.emissive).multiplyScalar(f.emissiveIntensity),f.map&&(m.map.value=f.map,e(f.map,m.mapTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,e(f.alphaMap,m.alphaMapTransform)),f.bumpMap&&(m.bumpMap.value=f.bumpMap,e(f.bumpMap,m.bumpMapTransform),m.bumpScale.value=f.bumpScale,f.side===Xe&&(m.bumpScale.value*=-1)),f.normalMap&&(m.normalMap.value=f.normalMap,e(f.normalMap,m.normalMapTransform),m.normalScale.value.copy(f.normalScale),f.side===Xe&&m.normalScale.value.negate()),f.displacementMap&&(m.displacementMap.value=f.displacementMap,e(f.displacementMap,m.displacementMapTransform),m.displacementScale.value=f.displacementScale,m.displacementBias.value=f.displacementBias),f.emissiveMap&&(m.emissiveMap.value=f.emissiveMap,e(f.emissiveMap,m.emissiveMapTransform)),f.specularMap&&(m.specularMap.value=f.specularMap,e(f.specularMap,m.specularMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest);let w=t.get(f),b=w.envMap,M=w.envMapRotation;b&&(m.envMap.value=b,Hi.copy(M),Hi.x*=-1,Hi.y*=-1,Hi.z*=-1,b.isCubeTexture&&b.isRenderTargetTexture===!1&&(Hi.y*=-1,Hi.z*=-1),m.envMapRotation.value.setFromMatrix4(dy.makeRotationFromEuler(Hi)),m.flipEnvMap.value=b.isCubeTexture&&b.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=f.reflectivity,m.ior.value=f.ior,m.refractionRatio.value=f.refractionRatio),f.lightMap&&(m.lightMap.value=f.lightMap,m.lightMapIntensity.value=f.lightMapIntensity,e(f.lightMap,m.lightMapTransform)),f.aoMap&&(m.aoMap.value=f.aoMap,m.aoMapIntensity.value=f.aoMapIntensity,e(f.aoMap,m.aoMapTransform))}function o(m,f){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,f.map&&(m.map.value=f.map,e(f.map,m.mapTransform))}function a(m,f){m.dashSize.value=f.dashSize,m.totalSize.value=f.dashSize+f.gapSize,m.scale.value=f.scale}function l(m,f,w,b){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,m.size.value=f.size*w,m.scale.value=b*.5,f.map&&(m.map.value=f.map,e(f.map,m.uvTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,e(f.alphaMap,m.alphaMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest)}function h(m,f){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,m.rotation.value=f.rotation,f.map&&(m.map.value=f.map,e(f.map,m.mapTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,e(f.alphaMap,m.alphaMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest)}function c(m,f){m.specular.value.copy(f.specular),m.shininess.value=Math.max(f.shininess,1e-4)}function u(m,f){f.gradientMap&&(m.gradientMap.value=f.gradientMap)}function p(m,f){m.metalness.value=f.metalness,f.metalnessMap&&(m.metalnessMap.value=f.metalnessMap,e(f.metalnessMap,m.metalnessMapTransform)),m.roughness.value=f.roughness,f.roughnessMap&&(m.roughnessMap.value=f.roughnessMap,e(f.roughnessMap,m.roughnessMapTransform)),f.envMap&&(m.envMapIntensity.value=f.envMapIntensity)}function d(m,f,w){m.ior.value=f.ior,f.sheen>0&&(m.sheenColor.value.copy(f.sheenColor).multiplyScalar(f.sheen),m.sheenRoughness.value=f.sheenRoughness,f.sheenColorMap&&(m.sheenColorMap.value=f.sheenColorMap,e(f.sheenColorMap,m.sheenColorMapTransform)),f.sheenRoughnessMap&&(m.sheenRoughnessMap.value=f.sheenRoughnessMap,e(f.sheenRoughnessMap,m.sheenRoughnessMapTransform))),f.clearcoat>0&&(m.clearcoat.value=f.clearcoat,m.clearcoatRoughness.value=f.clearcoatRoughness,f.clearcoatMap&&(m.clearcoatMap.value=f.clearcoatMap,e(f.clearcoatMap,m.clearcoatMapTransform)),f.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=f.clearcoatRoughnessMap,e(f.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),f.clearcoatNormalMap&&(m.clearcoatNormalMap.value=f.clearcoatNormalMap,e(f.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(f.clearcoatNormalScale),f.side===Xe&&m.clearcoatNormalScale.value.negate())),f.dispersion>0&&(m.dispersion.value=f.dispersion),f.iridescence>0&&(m.iridescence.value=f.iridescence,m.iridescenceIOR.value=f.iridescenceIOR,m.iridescenceThicknessMinimum.value=f.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=f.iridescenceThicknessRange[1],f.iridescenceMap&&(m.iridescenceMap.value=f.iridescenceMap,e(f.iridescenceMap,m.iridescenceMapTransform)),f.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=f.iridescenceThicknessMap,e(f.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),f.transmission>0&&(m.transmission.value=f.transmission,m.transmissionSamplerMap.value=w.texture,m.transmissionSamplerSize.value.set(w.width,w.height),f.transmissionMap&&(m.transmissionMap.value=f.transmissionMap,e(f.transmissionMap,m.transmissionMapTransform)),m.thickness.value=f.thickness,f.thicknessMap&&(m.thicknessMap.value=f.thicknessMap,e(f.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=f.attenuationDistance,m.attenuationColor.value.copy(f.attenuationColor)),f.anisotropy>0&&(m.anisotropyVector.value.set(f.anisotropy*Math.cos(f.anisotropyRotation),f.anisotropy*Math.sin(f.anisotropyRotation)),f.anisotropyMap&&(m.anisotropyMap.value=f.anisotropyMap,e(f.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=f.specularIntensity,m.specularColor.value.copy(f.specularColor),f.specularColorMap&&(m.specularColorMap.value=f.specularColorMap,e(f.specularColorMap,m.specularColorMapTransform)),f.specularIntensityMap&&(m.specularIntensityMap.value=f.specularIntensityMap,e(f.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,f){f.matcap&&(m.matcap.value=f.matcap)}function x(m,f){let w=t.get(f).light;m.referencePosition.value.setFromMatrixPosition(w.matrixWorld),m.nearDistance.value=w.shadow.camera.near,m.farDistance.value=w.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function py(n,t,e,i){let s={},r={},o=[],a=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function l(w,b){let M=b.program;i.uniformBlockBinding(w,M)}function h(w,b){let M=s[w.id];M===void 0&&(g(w),M=c(w),s[w.id]=M,w.addEventListener("dispose",m));let O=b.program;i.updateUBOMapping(w,O);let E=t.render.frame;r[w.id]!==E&&(p(w),r[w.id]=E)}function c(w){let b=u();w.__bindingPointIndex=b;let M=n.createBuffer(),O=w.__size,E=w.usage;return n.bindBuffer(n.UNIFORM_BUFFER,M),n.bufferData(n.UNIFORM_BUFFER,O,E),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,b,M),M}function u(){for(let w=0;w<a;w++)if(o.indexOf(w)===-1)return o.push(w),w;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function p(w){let b=s[w.id],M=w.uniforms,O=w.__cache;n.bindBuffer(n.UNIFORM_BUFFER,b);for(let E=0,R=M.length;E<R;E++){let I=Array.isArray(M[E])?M[E]:[M[E]];for(let v=0,_=I.length;v<_;v++){let P=I[v];if(d(P,E,v,O)===!0){let U=P.__offset,C=Array.isArray(P.value)?P.value:[P.value],V=0;for(let $=0;$<C.length;$++){let z=C[$],K=x(z);typeof z=="number"||typeof z=="boolean"?(P.__data[0]=z,n.bufferSubData(n.UNIFORM_BUFFER,U+V,P.__data)):z.isMatrix3?(P.__data[0]=z.elements[0],P.__data[1]=z.elements[1],P.__data[2]=z.elements[2],P.__data[3]=0,P.__data[4]=z.elements[3],P.__data[5]=z.elements[4],P.__data[6]=z.elements[5],P.__data[7]=0,P.__data[8]=z.elements[6],P.__data[9]=z.elements[7],P.__data[10]=z.elements[8],P.__data[11]=0):(z.toArray(P.__data,V),V+=K.storage/Float32Array.BYTES_PER_ELEMENT)}n.bufferSubData(n.UNIFORM_BUFFER,U,P.__data)}}}n.bindBuffer(n.UNIFORM_BUFFER,null)}function d(w,b,M,O){let E=w.value,R=b+"_"+M;if(O[R]===void 0)return typeof E=="number"||typeof E=="boolean"?O[R]=E:O[R]=E.clone(),!0;{let I=O[R];if(typeof E=="number"||typeof E=="boolean"){if(I!==E)return O[R]=E,!0}else if(I.equals(E)===!1)return I.copy(E),!0}return!1}function g(w){let b=w.uniforms,M=0,O=16;for(let R=0,I=b.length;R<I;R++){let v=Array.isArray(b[R])?b[R]:[b[R]];for(let _=0,P=v.length;_<P;_++){let U=v[_],C=Array.isArray(U.value)?U.value:[U.value];for(let V=0,$=C.length;V<$;V++){let z=C[V],K=x(z),G=M%O,lt=G%K.boundary,nt=G+lt;M+=lt,nt!==0&&O-nt<K.storage&&(M+=O-nt),U.__data=new Float32Array(K.storage/Float32Array.BYTES_PER_ELEMENT),U.__offset=M,M+=K.storage}}}let E=M%O;return E>0&&(M+=O-E),w.__size=M,w.__cache={},this}function x(w){let b={boundary:0,storage:0};return typeof w=="number"||typeof w=="boolean"?(b.boundary=4,b.storage=4):w.isVector2?(b.boundary=8,b.storage=8):w.isVector3||w.isColor?(b.boundary=16,b.storage=12):w.isVector4?(b.boundary=16,b.storage=16):w.isMatrix3?(b.boundary=48,b.storage=48):w.isMatrix4?(b.boundary=64,b.storage=64):w.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",w),b}function m(w){let b=w.target;b.removeEventListener("dispose",m);let M=o.indexOf(b.__bindingPointIndex);o.splice(M,1),n.deleteBuffer(s[b.id]),delete s[b.id],delete r[b.id]}function f(){for(let w in s)n.deleteBuffer(s[w]);o=[],s={},r={}}return{bind:l,update:h,dispose:f}}function Co(n,t,e,i,s,r){let o=n.geometry.attributes.position;if(Qo.fromBufferAttribute(o,s),ta.fromBufferAttribute(o,r),e.distanceSqToSegment(Qo,ta,Nl,Bu)>i)return;Nl.applyMatrix4(n.matrixWorld);let l=t.ray.origin.distanceTo(Nl);if(!(l<t.near||l>t.far))return{distance:l,point:Bu.clone().applyMatrix4(n.matrixWorld),index:s,face:null,faceIndex:null,barycoord:null,object:n}}function gh(){let n=0,t=0,e=0,i=0;function s(r,o,a,l){n=r,t=a,e=-3*r+3*o-2*a-l,i=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,h){s(o,a,h*(a-r),h*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,h,c,u){let p=(o-r)/h-(a-r)/(h+c)+(a-o)/c,d=(a-o)/c-(l-o)/(c+u)+(l-a)/u;p*=c,d*=c,s(o,a,p,d)},calc:function(r){let o=r*r,a=o*r;return n+t*r+e*o+i*a}}}function Vu(n,t,e,i,s){let r=(i-t)*.5,o=(s-e)*.5,a=n*n,l=n*a;return(2*e-2*i+r+o)*l+(-3*e+3*i-2*r-o)*a+r*n+e}function fy(n,t){let e=1-n;return e*e*t}function my(n,t){return 2*(1-n)*n*t}function gy(n,t){return n*n*t}function Ar(n,t,e,i){return fy(n,t)+my(n,e)+gy(n,i)}function xy(n,t){let e=1-n;return e*e*e*t}function _y(n,t){let e=1-n;return 3*e*e*n*t}function vy(n,t){return 3*(1-n)*n*n*t}function yy(n,t){return n*n*n*t}function Cr(n,t,e,i,s){return xy(n,t)+_y(n,e)+vy(n,i)+yy(n,s)}function Do(n,t,e){return!n||!e&&n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function My(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function Xu(n,t){return n.distance-t.distance}function ah(n,t,e,i){let s=!0;if(n.layers.test(t.layers)&&n.raycast(t,e)===!1&&(s=!1),s===!0&&i===!0){let r=n.children;for(let o=0,a=r.length;o<a;o++)ah(r[o],t,e,!0)}}var Ji,Qi,fm,Od,mm,Yu,gm,Wn,yi,Xe,yn,_i,Is,Fd,Bd,zd,xm,$i,_m,vm,ym,bm,Mm,wm,Sm,Em,zl,Hl,Tm,Am,Cm,Rm,Pm,Im,Lm,Dm,Nm,Vl,$l,Gl,ks,Wl,Xl,ql,Yl,Zu,Um,km,vi,Om,Fm,Bm,zm,Hm,Vm,$m,ju,Os,Fs,Zl,jl,da,Kl,Wi,Jl,Mn,Gm,ro,Ln,ol,Xi,jn,Ku,Ju,Rr,lh,qi,Xn,Or,ch,hh,Bs,Qu,tp,ep,bn,np,ip,Ls,zs,sp,dh,rp,uh,ph,No,Uo,ko,Oo,Ql,tc,ec,nc,ic,sc,rc,oc,ac,lc,cc,hc,dc,uc,pc,fc,mc,gc,xc,_c,vc,Fo,yc,bc,op,Mc,wc,Sc,Bo,Ec,al,Hd,Vd,$d,Wm,Xm,ap,qm,gi,We,qs,ua,ae,ms,Gd,Ym,Zm,jm,lp,Km,Jm,Qm,tg,Wd,Xd,qn,zo,Kn,Ne,qd,Ds,Pr,cp,Nt,Zt,ll,Yd,ie,Zd,jd,Kd,Jd,Qd,gs,Tc,bg,Vo,Mg,ln,pe,Ac,Jn,$o,Cc,wn,F,hl,tu,Ve,zn,gn,oo,xs,_s,vs,hi,di,ki,_r,ao,lo,Oi,wg,vr,ul,Hs,Hn,pl,co,ui,fl,ho,ml,Yi,ne,ys,xn,Sg,Eg,pi,uo,Ke,eu,nu,Dn,Ir,Tg,iu,bs,Vn,po,yr,Ag,Cg,su,ru,ou,au,Rg,Ms,gl,Le,_n,$n,xl,Gn,ws,Ss,lu,_l,vl,yl,bl,Ml,wl,xi,dp,fi,fo,Xt,Ue,Pg,bi,Sn,we,mo,Qe,Go,Wo,ye,Ig,an,El,Es,Je,br,Pe,$e,cu,Fi,go,hu,xo,_o,vo,Tl,yo,du,bo,xe,cn,Ng,Ug,kg,Nn,$s,mi,uu,pu,He,Ts,As,Rc,Xo,Pc,Al,Og,Fg,vn,Bi,wo,Zi,qo,zg,Hg,Vg,$g,Gg,Wg,Xg,qg,Yg,Zg,jg,Kg,Jg,Qg,t0,e0,n0,i0,s0,r0,o0,a0,l0,c0,h0,d0,u0,p0,f0,m0,g0,x0,_0,v0,y0,b0,M0,w0,S0,E0,T0,A0,C0,R0,P0,I0,L0,D0,N0,U0,k0,O0,F0,B0,z0,H0,V0,$0,G0,W0,X0,q0,Y0,Z0,j0,K0,J0,Q0,tx,ex,nx,ix,sx,rx,ox,ax,lx,cx,hx,dx,ux,px,fx,mx,gx,xx,_x,vx,yx,bx,Mx,wx,Sx,Ex,Tx,Ax,Cx,Rx,Px,Ix,Lx,Dx,Nx,Ux,kx,Ox,Fx,Bx,zx,Hx,Vx,$x,Gx,Wx,Xx,qx,Yx,Zx,jx,Kx,Jx,Qx,t_,e_,n_,i_,s_,r_,o_,a_,l_,c_,h_,d_,u_,p_,f_,m_,g_,x_,__,te,Lt,In,So,zi,v_,Yo,Ps,fu,Gi,Cl,mu,Rl,Pl,Il,Ll,Vi,Cs,gu,Zo,jo,fp,yu,mp,gp,xp,bu,Mu,wu,Su,Eu,Ic,Lc,Dc,Dl,Us,Mv,wv,Cu,To,Lv,Dv,Uv,$v,Uc,kc,jv,Oc,Fc,ty,ey,iy,Bc,Yn,ly,Tr,cy,hy,zc,Hc,Hi,dy,Ko,Jo,Mi,Qo,ta,Fu,Mr,Ao,Nl,Bu,Lr,zu,Hu,Gs,En,ea,Vc,Ro,Ul,kl,Ol,Ws,$c,Gc,Wc,Xc,qc,na,Yc,by,Po,Io,Fl,Lo,Dr,wi,ia,sa,Qn,Xs,Zc,jc,Kc,Tn,ji,Jc,Qc,th,ra,Ki,eh,nh,wy,ih,oa,Bl,$u,Gu,sh,rh,aa,la,xh,Sy,_h,Ey,Ty,Ay,Cy,Ry,Py,Iy,oh,ge,Vb,Wu,ca,Nr,qu,Ur,kr,ha,js=ke(()=>{Ji={LEFT:0,MIDDLE:1,RIGHT:2,ROTATE:0,DOLLY:1,PAN:2},Qi={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},fm=0,Od=1,mm=2,Yu=1,gm=2,Wn=3,yi=0,Xe=1,yn=2,_i=0,Is=1,Fd=2,Bd=3,zd=4,xm=5,$i=100,_m=101,vm=102,ym=103,bm=104,Mm=200,wm=201,Sm=202,Em=203,zl=204,Hl=205,Tm=206,Am=207,Cm=208,Rm=209,Pm=210,Im=211,Lm=212,Dm=213,Nm=214,Vl=0,$l=1,Gl=2,ks=3,Wl=4,Xl=5,ql=6,Yl=7,Zu=0,Um=1,km=2,vi=0,Om=1,Fm=2,Bm=3,zm=4,Hm=5,Vm=6,$m=7,ju=300,Os=301,Fs=302,Zl=303,jl=304,da=306,Kl=1e3,Wi=1001,Jl=1002,Mn=1003,Gm=1004,ro=1005,Ln=1006,ol=1007,Xi=1008,jn=1009,Ku=1010,Ju=1011,Rr=1012,lh=1013,qi=1014,Xn=1015,Or=1016,ch=1017,hh=1018,Bs=1020,Qu=35902,tp=1021,ep=1022,bn=1023,np=1024,ip=1025,Ls=1026,zs=1027,sp=1028,dh=1029,rp=1030,uh=1031,ph=1033,No=33776,Uo=33777,ko=33778,Oo=33779,Ql=35840,tc=35841,ec=35842,nc=35843,ic=36196,sc=37492,rc=37496,oc=37808,ac=37809,lc=37810,cc=37811,hc=37812,dc=37813,uc=37814,pc=37815,fc=37816,mc=37817,gc=37818,xc=37819,_c=37820,vc=37821,Fo=36492,yc=36494,bc=36495,op=36283,Mc=36284,wc=36285,Sc=36286,Bo=2300,Ec=2301,al=2302,Hd=2400,Vd=2401,$d=2402,Wm=3200,Xm=3201,ap=0,qm=1,gi="",We="srgb",qs="srgb-linear",ua="linear",ae="srgb",ms=7680,Gd=519,Ym=512,Zm=513,jm=514,lp=515,Km=516,Jm=517,Qm=518,tg=519,Wd=35044,Xd="300 es",qn=2e3,zo=2001,Kn=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){if(this._listeners===void 0)return!1;let i=this._listeners;return i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){if(this._listeners===void 0)return;let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){if(this._listeners===void 0)return;let i=this._listeners[t.type];if(i!==void 0){t.target=this;let s=i.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,t);t.target=null}}},Ne=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],qd=1234567,Ds=Math.PI/180,Pr=180/Math.PI;cp={DEG2RAD:Ds,RAD2DEG:Pr,generateUUID:Ys,clamp:Ie,euclideanModulo:fh,mapLinear:eg,inverseLerp:ng,lerp:Er,damp:ig,pingpong:sg,smoothstep:rg,smootherstep:og,randInt:ag,randFloat:lg,randFloatSpread:cg,seededRandom:hg,degToRad:dg,radToDeg:ug,isPowerOfTwo:pg,ceilPowerOfTwo:fg,floorPowerOfTwo:mg,setQuaternionFromProperEuler:gg,normalize:Be,denormalize:Rs},Nt=class n{constructor(t=0,e=0){n.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,s=t.elements;return this.x=s[0]*e+s[3]*i+s[6],this.y=s[1]*e+s[4]*i+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(Ie(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),s=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*i-o*s+t.x,this.y=r*s+o*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Zt=class n{constructor(t,e,i,s,r,o,a,l,h){n.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,o,a,l,h)}set(t,e,i,s,r,o,a,l,h){let c=this.elements;return c[0]=t,c[1]=s,c[2]=a,c[3]=e,c[4]=r,c[5]=l,c[6]=i,c[7]=o,c[8]=h,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,s=e.elements,r=this.elements,o=i[0],a=i[3],l=i[6],h=i[1],c=i[4],u=i[7],p=i[2],d=i[5],g=i[8],x=s[0],m=s[3],f=s[6],w=s[1],b=s[4],M=s[7],O=s[2],E=s[5],R=s[8];return r[0]=o*x+a*w+l*O,r[3]=o*m+a*b+l*E,r[6]=o*f+a*M+l*R,r[1]=h*x+c*w+u*O,r[4]=h*m+c*b+u*E,r[7]=h*f+c*M+u*R,r[2]=p*x+d*w+g*O,r[5]=p*m+d*b+g*E,r[8]=p*f+d*M+g*R,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],h=t[7],c=t[8];return e*o*c-e*a*h-i*r*c+i*a*l+s*r*h-s*o*l}invert(){let t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],h=t[7],c=t[8],u=c*o-a*h,p=a*l-c*r,d=h*r-o*l,g=e*u+i*p+s*d;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/g;return t[0]=u*x,t[1]=(s*h-c*i)*x,t[2]=(a*i-s*o)*x,t[3]=p*x,t[4]=(c*e-s*l)*x,t[5]=(s*r-a*e)*x,t[6]=d*x,t[7]=(i*l-h*e)*x,t[8]=(o*e-i*r)*x,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,s,r,o,a){let l=Math.cos(r),h=Math.sin(r);return this.set(i*l,i*h,-i*(l*o+h*a)+o+t,-s*h,s*l,-s*(-h*o+l*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(ll.makeScale(t,e)),this}rotate(t){return this.premultiply(ll.makeRotation(-t)),this}translate(t,e){return this.premultiply(ll.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let s=0;s<9;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}},ll=new Zt;Yd={};ie={enabled:!0,workingColorSpace:qs,spaces:{},convert:function(n,t,e){return this.enabled===!1||t===e||!t||!e||(this.spaces[t].transfer===ae&&(n.r=Zn(n.r),n.g=Zn(n.g),n.b=Zn(n.b)),this.spaces[t].primaries!==this.spaces[e].primaries&&(n.applyMatrix3(this.spaces[t].toXYZ),n.applyMatrix3(this.spaces[e].fromXYZ)),this.spaces[e].transfer===ae&&(n.r=Ns(n.r),n.g=Ns(n.g),n.b=Ns(n.b))),n},fromWorkingColorSpace:function(n,t){return this.convert(n,this.workingColorSpace,t)},toWorkingColorSpace:function(n,t){return this.convert(n,t,this.workingColorSpace)},getPrimaries:function(n){return this.spaces[n].primaries},getTransfer:function(n){return n===gi?ua:this.spaces[n].transfer},getLuminanceCoefficients:function(n,t=this.workingColorSpace){return n.fromArray(this.spaces[t].luminanceCoefficients)},define:function(n){Object.assign(this.spaces,n)},_getMatrix:function(n,t,e){return n.copy(this.spaces[t].toXYZ).multiply(this.spaces[e].fromXYZ)},_getDrawingBufferColorSpace:function(n){return this.spaces[n].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(n=this.workingColorSpace){return this.spaces[n].workingColorSpaceConfig.unpackColorSpace}};Zd=[.64,.33,.3,.6,.15,.06],jd=[.2126,.7152,.0722],Kd=[.3127,.329],Jd=new Zt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Qd=new Zt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);ie.define({[qs]:{primaries:Zd,whitePoint:Kd,transfer:ua,toXYZ:Jd,fromXYZ:Qd,luminanceCoefficients:jd,workingColorSpaceConfig:{unpackColorSpace:We},outputColorSpaceConfig:{drawingBufferColorSpace:We}},[We]:{primaries:Zd,whitePoint:Kd,transfer:ae,toXYZ:Jd,fromXYZ:Qd,luminanceCoefficients:jd,outputColorSpaceConfig:{drawingBufferColorSpace:We}}});Tc=class{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let e;if(t instanceof HTMLCanvasElement)e=t;else{gs===void 0&&(gs=Ho("canvas")),gs.width=t.width,gs.height=t.height;let i=gs.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),e=gs}return e.width>2048||e.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),e.toDataURL("image/jpeg",.6)):e.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Ho("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let s=i.getImageData(0,0,t.width,t.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=Zn(r[o]/255)*255;return i.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(Zn(e[i]/255)*255):e[i]=Zn(e[i]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},bg=0,Vo=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:bg++}),this.uuid=Ys(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(cl(s[o].image)):r.push(cl(s[o]))}else r=cl(s);i.url=r}return e||(t.images[this.uuid]=i),i}};Mg=0,ln=class n extends Kn{constructor(t=n.DEFAULT_IMAGE,e=n.DEFAULT_MAPPING,i=Wi,s=Wi,r=Ln,o=Xi,a=bn,l=jn,h=n.DEFAULT_ANISOTROPY,c=gi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Mg++}),this.uuid=Ys(),this.name="",this.source=new Vo(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=h,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Nt(0,0),this.repeat=new Nt(1,1),this.center=new Nt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Zt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=c,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==ju)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Kl:t.x=t.x-Math.floor(t.x);break;case Wi:t.x=t.x<0?0:1;break;case Jl:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Kl:t.y=t.y-Math.floor(t.y);break;case Wi:t.y=t.y<0?0:1;break;case Jl:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};ln.DEFAULT_IMAGE=null;ln.DEFAULT_MAPPING=ju;ln.DEFAULT_ANISOTROPY=1;pe=class n{constructor(t=0,e=0,i=0,s=1){n.prototype.isVector4=!0,this.x=t,this.y=e,this.z=i,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,s){return this.x=t,this.y=e,this.z=i,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,s=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*s+o[12]*r,this.y=o[1]*e+o[5]*i+o[9]*s+o[13]*r,this.z=o[2]*e+o[6]*i+o[10]*s+o[14]*r,this.w=o[3]*e+o[7]*i+o[11]*s+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,s,r,l=t.elements,h=l[0],c=l[4],u=l[8],p=l[1],d=l[5],g=l[9],x=l[2],m=l[6],f=l[10];if(Math.abs(c-p)<.01&&Math.abs(u-x)<.01&&Math.abs(g-m)<.01){if(Math.abs(c+p)<.1&&Math.abs(u+x)<.1&&Math.abs(g+m)<.1&&Math.abs(h+d+f-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let b=(h+1)/2,M=(d+1)/2,O=(f+1)/2,E=(c+p)/4,R=(u+x)/4,I=(g+m)/4;return b>M&&b>O?b<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(b),s=E/i,r=R/i):M>O?M<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(M),i=E/s,r=I/s):O<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(O),i=R/r,s=I/r),this.set(i,s,r,e),this}let w=Math.sqrt((m-g)*(m-g)+(u-x)*(u-x)+(p-c)*(p-c));return Math.abs(w)<.001&&(w=1),this.x=(m-g)/w,this.y=(u-x)/w,this.z=(p-c)/w,this.w=Math.acos((h+d+f-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this.w=Math.max(t.w,Math.min(e.w,this.w)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this.w=Math.max(t,Math.min(e,this.w)),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Ac=class extends Kn{constructor(t=1,e=1,i={}){super(),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=1,this.scissor=new pe(0,0,t,e),this.scissorTest=!1,this.viewport=new pe(0,0,t,e);let s={width:t,height:e,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Ln,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);let r=new ln(s,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);r.flipY=!1,r.generateMipmaps=i.generateMipmaps,r.internalFormat=i.internalFormat,this.textures=[];let o=i.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,e,i=1){if(this.width!==t||this.height!==e||this.depth!==i){this.width=t,this.height=e,this.depth=i;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=i;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let i=0,s=t.textures.length;i<s;i++)this.textures[i]=t.textures[i].clone(),this.textures[i].isRenderTargetTexture=!0;let e=Object.assign({},t.texture.image);return this.texture.source=new Vo(e),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},Jn=class extends Ac{constructor(t=1,e=1,i={}){super(t,e,i),this.isWebGLRenderTarget=!0}},$o=class extends ln{constructor(t=null,e=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=Mn,this.minFilter=Mn,this.wrapR=Wi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}},Cc=class extends ln{constructor(t=null,e=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=Mn,this.minFilter=Mn,this.wrapR=Wi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},wn=class{constructor(t=0,e=0,i=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=s}static slerpFlat(t,e,i,s,r,o,a){let l=i[s+0],h=i[s+1],c=i[s+2],u=i[s+3],p=r[o+0],d=r[o+1],g=r[o+2],x=r[o+3];if(a===0){t[e+0]=l,t[e+1]=h,t[e+2]=c,t[e+3]=u;return}if(a===1){t[e+0]=p,t[e+1]=d,t[e+2]=g,t[e+3]=x;return}if(u!==x||l!==p||h!==d||c!==g){let m=1-a,f=l*p+h*d+c*g+u*x,w=f>=0?1:-1,b=1-f*f;if(b>Number.EPSILON){let O=Math.sqrt(b),E=Math.atan2(O,f*w);m=Math.sin(m*E)/O,a=Math.sin(a*E)/O}let M=a*w;if(l=l*m+p*M,h=h*m+d*M,c=c*m+g*M,u=u*m+x*M,m===1-a){let O=1/Math.sqrt(l*l+h*h+c*c+u*u);l*=O,h*=O,c*=O,u*=O}}t[e]=l,t[e+1]=h,t[e+2]=c,t[e+3]=u}static multiplyQuaternionsFlat(t,e,i,s,r,o){let a=i[s],l=i[s+1],h=i[s+2],c=i[s+3],u=r[o],p=r[o+1],d=r[o+2],g=r[o+3];return t[e]=a*g+c*u+l*d-h*p,t[e+1]=l*g+c*p+h*u-a*d,t[e+2]=h*g+c*d+a*p-l*u,t[e+3]=c*g-a*u-l*p-h*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,s){return this._x=t,this._y=e,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,s=t._y,r=t._z,o=t._order,a=Math.cos,l=Math.sin,h=a(i/2),c=a(s/2),u=a(r/2),p=l(i/2),d=l(s/2),g=l(r/2);switch(o){case"XYZ":this._x=p*c*u+h*d*g,this._y=h*d*u-p*c*g,this._z=h*c*g+p*d*u,this._w=h*c*u-p*d*g;break;case"YXZ":this._x=p*c*u+h*d*g,this._y=h*d*u-p*c*g,this._z=h*c*g-p*d*u,this._w=h*c*u+p*d*g;break;case"ZXY":this._x=p*c*u-h*d*g,this._y=h*d*u+p*c*g,this._z=h*c*g+p*d*u,this._w=h*c*u-p*d*g;break;case"ZYX":this._x=p*c*u-h*d*g,this._y=h*d*u+p*c*g,this._z=h*c*g-p*d*u,this._w=h*c*u+p*d*g;break;case"YZX":this._x=p*c*u+h*d*g,this._y=h*d*u+p*c*g,this._z=h*c*g-p*d*u,this._w=h*c*u-p*d*g;break;case"XZY":this._x=p*c*u-h*d*g,this._y=h*d*u-p*c*g,this._z=h*c*g+p*d*u,this._w=h*c*u+p*d*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,s=Math.sin(i);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],s=e[4],r=e[8],o=e[1],a=e[5],l=e[9],h=e[2],c=e[6],u=e[10],p=i+a+u;if(p>0){let d=.5/Math.sqrt(p+1);this._w=.25/d,this._x=(c-l)*d,this._y=(r-h)*d,this._z=(o-s)*d}else if(i>a&&i>u){let d=2*Math.sqrt(1+i-a-u);this._w=(c-l)/d,this._x=.25*d,this._y=(s+o)/d,this._z=(r+h)/d}else if(a>u){let d=2*Math.sqrt(1+a-i-u);this._w=(r-h)/d,this._x=(s+o)/d,this._y=.25*d,this._z=(l+c)/d}else{let d=2*Math.sqrt(1+u-i-a);this._w=(o-s)/d,this._x=(r+h)/d,this._y=(l+c)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<Number.EPSILON?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Ie(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let s=Math.min(1,e/i);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,s=t._y,r=t._z,o=t._w,a=e._x,l=e._y,h=e._z,c=e._w;return this._x=i*c+o*a+s*h-r*l,this._y=s*c+o*l+r*a-i*h,this._z=r*c+o*h+i*l-s*a,this._w=o*c-i*a-s*l-r*h,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let i=this._x,s=this._y,r=this._z,o=this._w,a=o*t._w+i*t._x+s*t._y+r*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=i,this._y=s,this._z=r,this;let l=1-a*a;if(l<=Number.EPSILON){let d=1-e;return this._w=d*o+e*this._w,this._x=d*i+e*this._x,this._y=d*s+e*this._y,this._z=d*r+e*this._z,this.normalize(),this}let h=Math.sqrt(l),c=Math.atan2(h,a),u=Math.sin((1-e)*c)/h,p=Math.sin(e*c)/h;return this._w=o*u+this._w*p,this._x=i*u+this._x*p,this._y=s*u+this._y*p,this._z=r*u+this._z*p,this._onChangeCallback(),this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),s=Math.sqrt(1-i),r=Math.sqrt(i);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},F=class n{constructor(t=0,e=0,i=0){n.prototype.isVector3=!0,this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(tu.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(tu.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6]*s,this.y=r[1]*e+r[4]*i+r[7]*s,this.z=r[2]*e+r[5]*i+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,s=this.z,r=t.elements,o=1/(r[3]*e+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*i+r[8]*s+r[12])*o,this.y=(r[1]*e+r[5]*i+r[9]*s+r[13])*o,this.z=(r[2]*e+r[6]*i+r[10]*s+r[14])*o,this}applyQuaternion(t){let e=this.x,i=this.y,s=this.z,r=t.x,o=t.y,a=t.z,l=t.w,h=2*(o*s-a*i),c=2*(a*e-r*s),u=2*(r*i-o*e);return this.x=e+l*h+o*u-a*c,this.y=i+l*c+a*h-r*u,this.z=s+l*u+r*c-o*h,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*i+r[8]*s,this.y=r[1]*e+r[5]*i+r[9]*s,this.z=r[2]*e+r[6]*i+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,s=t.y,r=t.z,o=e.x,a=e.y,l=e.z;return this.x=s*l-r*a,this.y=r*o-i*l,this.z=i*a-s*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return hl.copy(this).projectOnVector(t),this.sub(hl)}reflect(t){return this.sub(hl.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(Ie(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,s=this.z-t.z;return e*e+i*i+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let s=Math.sin(e)*t;return this.x=s*Math.sin(i),this.y=Math.cos(e)*t,this.z=s*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},hl=new F,tu=new wn,Ve=class{constructor(t=new F(1/0,1/0,1/0),e=new F(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(gn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(gn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=gn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let r=i.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,gn):gn.fromBufferAttribute(r,o),gn.applyMatrix4(t.matrixWorld),this.expandByPoint(gn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),oo.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),oo.copy(i.boundingBox)),oo.applyMatrix4(t.matrixWorld),this.union(oo)}let s=t.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,gn),gn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(_r),ao.subVectors(this.max,_r),xs.subVectors(t.a,_r),_s.subVectors(t.b,_r),vs.subVectors(t.c,_r),hi.subVectors(_s,xs),di.subVectors(vs,_s),ki.subVectors(xs,vs);let e=[0,-hi.z,hi.y,0,-di.z,di.y,0,-ki.z,ki.y,hi.z,0,-hi.x,di.z,0,-di.x,ki.z,0,-ki.x,-hi.y,hi.x,0,-di.y,di.x,0,-ki.y,ki.x,0];return!dl(e,xs,_s,vs,ao)||(e=[1,0,0,0,1,0,0,0,1],!dl(e,xs,_s,vs,ao))?!1:(lo.crossVectors(hi,di),e=[lo.x,lo.y,lo.z],dl(e,xs,_s,vs,ao))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,gn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(gn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(zn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),zn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),zn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),zn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),zn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),zn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),zn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),zn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(zn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}},zn=[new F,new F,new F,new F,new F,new F,new F,new F],gn=new F,oo=new Ve,xs=new F,_s=new F,vs=new F,hi=new F,di=new F,ki=new F,_r=new F,ao=new F,lo=new F,Oi=new F;wg=new Ve,vr=new F,ul=new F,Hs=class{constructor(t=new F,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):wg.setFromPoints(t).getCenter(i);let s=0;for(let r=0,o=t.length;r<o;r++)s=Math.max(s,i.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;vr.subVectors(t,this.center);let e=vr.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),s=(i-this.radius)*.5;this.center.addScaledVector(vr,s/i),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(ul.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(vr.copy(t.center).add(ul)),this.expandByPoint(vr.copy(t.center).sub(ul))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}},Hn=new F,pl=new F,co=new F,ui=new F,fl=new F,ho=new F,ml=new F,Yi=class{constructor(t=new F,e=new F(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Hn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let i=e.dot(this.direction);return i<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=Hn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Hn.copy(this.origin).addScaledVector(this.direction,e),Hn.distanceToSquared(t))}distanceSqToSegment(t,e,i,s){pl.copy(t).add(e).multiplyScalar(.5),co.copy(e).sub(t).normalize(),ui.copy(this.origin).sub(pl);let r=t.distanceTo(e)*.5,o=-this.direction.dot(co),a=ui.dot(this.direction),l=-ui.dot(co),h=ui.lengthSq(),c=Math.abs(1-o*o),u,p,d,g;if(c>0)if(u=o*l-a,p=o*a-l,g=r*c,u>=0)if(p>=-g)if(p<=g){let x=1/c;u*=x,p*=x,d=u*(u+o*p+2*a)+p*(o*u+p+2*l)+h}else p=r,u=Math.max(0,-(o*p+a)),d=-u*u+p*(p+2*l)+h;else p=-r,u=Math.max(0,-(o*p+a)),d=-u*u+p*(p+2*l)+h;else p<=-g?(u=Math.max(0,-(-o*r+a)),p=u>0?-r:Math.min(Math.max(-r,-l),r),d=-u*u+p*(p+2*l)+h):p<=g?(u=0,p=Math.min(Math.max(-r,-l),r),d=p*(p+2*l)+h):(u=Math.max(0,-(o*r+a)),p=u>0?r:Math.min(Math.max(-r,-l),r),d=-u*u+p*(p+2*l)+h);else p=o>0?-r:r,u=Math.max(0,-(o*p+a)),d=-u*u+p*(p+2*l)+h;return i&&i.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(pl).addScaledVector(co,p),d}intersectSphere(t,e){Hn.subVectors(t.center,this.origin);let i=Hn.dot(this.direction),s=Hn.dot(Hn)-i*i,r=t.radius*t.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=i-o,l=i+o;return l<0?null:a<0?this.at(l,e):this.at(a,e)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(t.normal)+t.constant)/e;return i>=0?i:null}intersectPlane(t,e){let i=this.distanceToPlane(t);return i===null?null:this.at(i,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let i,s,r,o,a,l,h=1/this.direction.x,c=1/this.direction.y,u=1/this.direction.z,p=this.origin;return h>=0?(i=(t.min.x-p.x)*h,s=(t.max.x-p.x)*h):(i=(t.max.x-p.x)*h,s=(t.min.x-p.x)*h),c>=0?(r=(t.min.y-p.y)*c,o=(t.max.y-p.y)*c):(r=(t.max.y-p.y)*c,o=(t.min.y-p.y)*c),i>o||r>s||((r>i||isNaN(i))&&(i=r),(o<s||isNaN(s))&&(s=o),u>=0?(a=(t.min.z-p.z)*u,l=(t.max.z-p.z)*u):(a=(t.max.z-p.z)*u,l=(t.min.z-p.z)*u),i>l||a>s)||((a>i||i!==i)&&(i=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(i>=0?i:s,e)}intersectsBox(t){return this.intersectBox(t,Hn)!==null}intersectTriangle(t,e,i,s,r){fl.subVectors(e,t),ho.subVectors(i,t),ml.crossVectors(fl,ho);let o=this.direction.dot(ml),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;ui.subVectors(this.origin,t);let l=a*this.direction.dot(ho.crossVectors(ui,ho));if(l<0)return null;let h=a*this.direction.dot(fl.cross(ui));if(h<0||l+h>o)return null;let c=-a*ui.dot(ml);return c<0?null:this.at(c/o,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},ne=class n{constructor(t,e,i,s,r,o,a,l,h,c,u,p,d,g,x,m){n.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,o,a,l,h,c,u,p,d,g,x,m)}set(t,e,i,s,r,o,a,l,h,c,u,p,d,g,x,m){let f=this.elements;return f[0]=t,f[4]=e,f[8]=i,f[12]=s,f[1]=r,f[5]=o,f[9]=a,f[13]=l,f[2]=h,f[6]=c,f[10]=u,f[14]=p,f[3]=d,f[7]=g,f[11]=x,f[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,i=t.elements,s=1/ys.setFromMatrixColumn(t,0).length(),r=1/ys.setFromMatrixColumn(t,1).length(),o=1/ys.setFromMatrixColumn(t,2).length();return e[0]=i[0]*s,e[1]=i[1]*s,e[2]=i[2]*s,e[3]=0,e[4]=i[4]*r,e[5]=i[5]*r,e[6]=i[6]*r,e[7]=0,e[8]=i[8]*o,e[9]=i[9]*o,e[10]=i[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,s=t.y,r=t.z,o=Math.cos(i),a=Math.sin(i),l=Math.cos(s),h=Math.sin(s),c=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let p=o*c,d=o*u,g=a*c,x=a*u;e[0]=l*c,e[4]=-l*u,e[8]=h,e[1]=d+g*h,e[5]=p-x*h,e[9]=-a*l,e[2]=x-p*h,e[6]=g+d*h,e[10]=o*l}else if(t.order==="YXZ"){let p=l*c,d=l*u,g=h*c,x=h*u;e[0]=p+x*a,e[4]=g*a-d,e[8]=o*h,e[1]=o*u,e[5]=o*c,e[9]=-a,e[2]=d*a-g,e[6]=x+p*a,e[10]=o*l}else if(t.order==="ZXY"){let p=l*c,d=l*u,g=h*c,x=h*u;e[0]=p-x*a,e[4]=-o*u,e[8]=g+d*a,e[1]=d+g*a,e[5]=o*c,e[9]=x-p*a,e[2]=-o*h,e[6]=a,e[10]=o*l}else if(t.order==="ZYX"){let p=o*c,d=o*u,g=a*c,x=a*u;e[0]=l*c,e[4]=g*h-d,e[8]=p*h+x,e[1]=l*u,e[5]=x*h+p,e[9]=d*h-g,e[2]=-h,e[6]=a*l,e[10]=o*l}else if(t.order==="YZX"){let p=o*l,d=o*h,g=a*l,x=a*h;e[0]=l*c,e[4]=x-p*u,e[8]=g*u+d,e[1]=u,e[5]=o*c,e[9]=-a*c,e[2]=-h*c,e[6]=d*u+g,e[10]=p-x*u}else if(t.order==="XZY"){let p=o*l,d=o*h,g=a*l,x=a*h;e[0]=l*c,e[4]=-u,e[8]=h*c,e[1]=p*u+x,e[5]=o*c,e[9]=d*u-g,e[2]=g*u-d,e[6]=a*c,e[10]=x*u+p}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Sg,t,Eg)}lookAt(t,e,i){let s=this.elements;return Ke.subVectors(t,e),Ke.lengthSq()===0&&(Ke.z=1),Ke.normalize(),pi.crossVectors(i,Ke),pi.lengthSq()===0&&(Math.abs(i.z)===1?Ke.x+=1e-4:Ke.z+=1e-4,Ke.normalize(),pi.crossVectors(i,Ke)),pi.normalize(),uo.crossVectors(Ke,pi),s[0]=pi.x,s[4]=uo.x,s[8]=Ke.x,s[1]=pi.y,s[5]=uo.y,s[9]=Ke.y,s[2]=pi.z,s[6]=uo.z,s[10]=Ke.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,s=e.elements,r=this.elements,o=i[0],a=i[4],l=i[8],h=i[12],c=i[1],u=i[5],p=i[9],d=i[13],g=i[2],x=i[6],m=i[10],f=i[14],w=i[3],b=i[7],M=i[11],O=i[15],E=s[0],R=s[4],I=s[8],v=s[12],_=s[1],P=s[5],U=s[9],C=s[13],V=s[2],$=s[6],z=s[10],K=s[14],G=s[3],lt=s[7],nt=s[11],mt=s[15];return r[0]=o*E+a*_+l*V+h*G,r[4]=o*R+a*P+l*$+h*lt,r[8]=o*I+a*U+l*z+h*nt,r[12]=o*v+a*C+l*K+h*mt,r[1]=c*E+u*_+p*V+d*G,r[5]=c*R+u*P+p*$+d*lt,r[9]=c*I+u*U+p*z+d*nt,r[13]=c*v+u*C+p*K+d*mt,r[2]=g*E+x*_+m*V+f*G,r[6]=g*R+x*P+m*$+f*lt,r[10]=g*I+x*U+m*z+f*nt,r[14]=g*v+x*C+m*K+f*mt,r[3]=w*E+b*_+M*V+O*G,r[7]=w*R+b*P+M*$+O*lt,r[11]=w*I+b*U+M*z+O*nt,r[15]=w*v+b*C+M*K+O*mt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],s=t[8],r=t[12],o=t[1],a=t[5],l=t[9],h=t[13],c=t[2],u=t[6],p=t[10],d=t[14],g=t[3],x=t[7],m=t[11],f=t[15];return g*(+r*l*u-s*h*u-r*a*p+i*h*p+s*a*d-i*l*d)+x*(+e*l*d-e*h*p+r*o*p-s*o*d+s*h*c-r*l*c)+m*(+e*h*u-e*a*d-r*o*u+i*o*d+r*a*c-i*h*c)+f*(-s*a*c-e*l*u+e*a*p+s*o*u-i*o*p+i*l*c)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],h=t[7],c=t[8],u=t[9],p=t[10],d=t[11],g=t[12],x=t[13],m=t[14],f=t[15],w=u*m*h-x*p*h+x*l*d-a*m*d-u*l*f+a*p*f,b=g*p*h-c*m*h-g*l*d+o*m*d+c*l*f-o*p*f,M=c*x*h-g*u*h+g*a*d-o*x*d-c*a*f+o*u*f,O=g*u*l-c*x*l-g*a*p+o*x*p+c*a*m-o*u*m,E=e*w+i*b+s*M+r*O;if(E===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let R=1/E;return t[0]=w*R,t[1]=(x*p*r-u*m*r-x*s*d+i*m*d+u*s*f-i*p*f)*R,t[2]=(a*m*r-x*l*r+x*s*h-i*m*h-a*s*f+i*l*f)*R,t[3]=(u*l*r-a*p*r-u*s*h+i*p*h+a*s*d-i*l*d)*R,t[4]=b*R,t[5]=(c*m*r-g*p*r+g*s*d-e*m*d-c*s*f+e*p*f)*R,t[6]=(g*l*r-o*m*r-g*s*h+e*m*h+o*s*f-e*l*f)*R,t[7]=(o*p*r-c*l*r+c*s*h-e*p*h-o*s*d+e*l*d)*R,t[8]=M*R,t[9]=(g*u*r-c*x*r-g*i*d+e*x*d+c*i*f-e*u*f)*R,t[10]=(o*x*r-g*a*r+g*i*h-e*x*h-o*i*f+e*a*f)*R,t[11]=(c*a*r-o*u*r-c*i*h+e*u*h+o*i*d-e*a*d)*R,t[12]=O*R,t[13]=(c*x*s-g*u*s+g*i*p-e*x*p-c*i*m+e*u*m)*R,t[14]=(g*a*s-o*x*s-g*i*l+e*x*l+o*i*m-e*a*m)*R,t[15]=(o*u*s-c*a*s+c*i*l-e*u*l-o*i*p+e*a*p)*R,this}scale(t){let e=this.elements,i=t.x,s=t.y,r=t.z;return e[0]*=i,e[4]*=s,e[8]*=r,e[1]*=i,e[5]*=s,e[9]*=r,e[2]*=i,e[6]*=s,e[10]*=r,e[3]*=i,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,s))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),s=Math.sin(e),r=1-i,o=t.x,a=t.y,l=t.z,h=r*o,c=r*a;return this.set(h*o+i,h*a-s*l,h*l+s*a,0,h*a+s*l,c*a+i,c*l-s*o,0,h*l-s*a,c*l+s*o,r*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,s,r,o){return this.set(1,i,r,0,t,1,o,0,e,s,1,0,0,0,0,1),this}compose(t,e,i){let s=this.elements,r=e._x,o=e._y,a=e._z,l=e._w,h=r+r,c=o+o,u=a+a,p=r*h,d=r*c,g=r*u,x=o*c,m=o*u,f=a*u,w=l*h,b=l*c,M=l*u,O=i.x,E=i.y,R=i.z;return s[0]=(1-(x+f))*O,s[1]=(d+M)*O,s[2]=(g-b)*O,s[3]=0,s[4]=(d-M)*E,s[5]=(1-(p+f))*E,s[6]=(m+w)*E,s[7]=0,s[8]=(g+b)*R,s[9]=(m-w)*R,s[10]=(1-(p+x))*R,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,i){let s=this.elements,r=ys.set(s[0],s[1],s[2]).length(),o=ys.set(s[4],s[5],s[6]).length(),a=ys.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],xn.copy(this);let h=1/r,c=1/o,u=1/a;return xn.elements[0]*=h,xn.elements[1]*=h,xn.elements[2]*=h,xn.elements[4]*=c,xn.elements[5]*=c,xn.elements[6]*=c,xn.elements[8]*=u,xn.elements[9]*=u,xn.elements[10]*=u,e.setFromRotationMatrix(xn),i.x=r,i.y=o,i.z=a,this}makePerspective(t,e,i,s,r,o,a=qn){let l=this.elements,h=2*r/(e-t),c=2*r/(i-s),u=(e+t)/(e-t),p=(i+s)/(i-s),d,g;if(a===qn)d=-(o+r)/(o-r),g=-2*o*r/(o-r);else if(a===zo)d=-o/(o-r),g=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return l[0]=h,l[4]=0,l[8]=u,l[12]=0,l[1]=0,l[5]=c,l[9]=p,l[13]=0,l[2]=0,l[6]=0,l[10]=d,l[14]=g,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,i,s,r,o,a=qn){let l=this.elements,h=1/(e-t),c=1/(i-s),u=1/(o-r),p=(e+t)*h,d=(i+s)*c,g,x;if(a===qn)g=(o+r)*u,x=-2*u;else if(a===zo)g=r*u,x=-1*u;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return l[0]=2*h,l[4]=0,l[8]=0,l[12]=-p,l[1]=0,l[5]=2*c,l[9]=0,l[13]=-d,l[2]=0,l[6]=0,l[10]=x,l[14]=-g,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let s=0;s<16;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}},ys=new F,xn=new ne,Sg=new F(0,0,0),Eg=new F(1,1,1),pi=new F,uo=new F,Ke=new F,eu=new ne,nu=new wn,Dn=class n{constructor(t=0,e=0,i=0,s=n.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,s=this._order){return this._x=t,this._y=e,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let s=t.elements,r=s[0],o=s[4],a=s[8],l=s[1],h=s[5],c=s[9],u=s[2],p=s[6],d=s[10];switch(e){case"XYZ":this._y=Math.asin(Ie(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-c,d),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(p,h),this._z=0);break;case"YXZ":this._x=Math.asin(-Ie(c,-1,1)),Math.abs(c)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(l,h)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Ie(p,-1,1)),Math.abs(p)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-o,h)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Ie(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(p,d),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,h));break;case"YZX":this._z=Math.asin(Ie(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-c,h),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-Ie(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(p,h),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-c,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return eu.makeRotationFromQuaternion(t),this.setFromRotationMatrix(eu,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return nu.setFromEuler(this),this.setFromQuaternion(nu,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Dn.DEFAULT_ORDER="XYZ";Ir=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Tg=0,iu=new F,bs=new wn,Vn=new ne,po=new F,yr=new F,Ag=new F,Cg=new wn,su=new F(1,0,0),ru=new F(0,1,0),ou=new F(0,0,1),au={type:"added"},Rg={type:"removed"},Ms={type:"childadded",child:null},gl={type:"childremoved",child:null},Le=class n extends Kn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Tg++}),this.uuid=Ys(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let t=new F,e=new Dn,i=new wn,s=new F(1,1,1);function r(){i.setFromEuler(e,!1)}function o(){e.setFromQuaternion(i,void 0,!1)}e._onChange(r),i._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ne},normalMatrix:{value:new Zt}}),this.matrix=new ne,this.matrixWorld=new ne,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ir,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return bs.setFromAxisAngle(t,e),this.quaternion.multiply(bs),this}rotateOnWorldAxis(t,e){return bs.setFromAxisAngle(t,e),this.quaternion.premultiply(bs),this}rotateX(t){return this.rotateOnAxis(su,t)}rotateY(t){return this.rotateOnAxis(ru,t)}rotateZ(t){return this.rotateOnAxis(ou,t)}translateOnAxis(t,e){return iu.copy(t).applyQuaternion(this.quaternion),this.position.add(iu.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(su,t)}translateY(t){return this.translateOnAxis(ru,t)}translateZ(t){return this.translateOnAxis(ou,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Vn.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?po.copy(t):po.set(t,e,i);let s=this.parent;this.updateWorldMatrix(!0,!1),yr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Vn.lookAt(yr,po,this.up):Vn.lookAt(po,yr,this.up),this.quaternion.setFromRotationMatrix(Vn),s&&(Vn.extractRotation(s.matrixWorld),bs.setFromRotationMatrix(Vn),this.quaternion.premultiply(bs.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(au),Ms.child=t,this.dispatchEvent(Ms),Ms.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Rg),gl.child=t,this.dispatchEvent(gl),gl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Vn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Vn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Vn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(au),Ms.child=t,this.dispatchEvent(Ms),Ms.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,s=this.children.length;i<s;i++){let o=this.children[i].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(yr,t,Ag),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(yr,Cg,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let h=0,c=l.length;h<c;h++){let u=l[h];r(t.shapes,u)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,h=this.material.length;l<h;l++)a.push(r(t.materials,this.material[l]));s.material=a}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];s.animations.push(r(t.animations,l))}}if(e){let a=o(t.geometries),l=o(t.materials),h=o(t.textures),c=o(t.images),u=o(t.shapes),p=o(t.skeletons),d=o(t.animations),g=o(t.nodes);a.length>0&&(i.geometries=a),l.length>0&&(i.materials=l),h.length>0&&(i.textures=h),c.length>0&&(i.images=c),u.length>0&&(i.shapes=u),p.length>0&&(i.skeletons=p),d.length>0&&(i.animations=d),g.length>0&&(i.nodes=g)}return i.object=s,i;function o(a){let l=[];for(let h in a){let c=a[h];delete c.metadata,l.push(c)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let s=t.children[i];this.add(s.clone())}return this}};Le.DEFAULT_UP=new F(0,1,0);Le.DEFAULT_MATRIX_AUTO_UPDATE=!0;Le.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;_n=new F,$n=new F,xl=new F,Gn=new F,ws=new F,Ss=new F,lu=new F,_l=new F,vl=new F,yl=new F,bl=new pe,Ml=new pe,wl=new pe,xi=class n{constructor(t=new F,e=new F,i=new F){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,s){s.subVectors(i,e),_n.subVectors(t,e),s.cross(_n);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,i,s,r){_n.subVectors(s,e),$n.subVectors(i,e),xl.subVectors(t,e);let o=_n.dot(_n),a=_n.dot($n),l=_n.dot(xl),h=$n.dot($n),c=$n.dot(xl),u=o*h-a*a;if(u===0)return r.set(0,0,0),null;let p=1/u,d=(h*l-a*c)*p,g=(o*c-a*l)*p;return r.set(1-d-g,g,d)}static containsPoint(t,e,i,s){return this.getBarycoord(t,e,i,s,Gn)===null?!1:Gn.x>=0&&Gn.y>=0&&Gn.x+Gn.y<=1}static getInterpolation(t,e,i,s,r,o,a,l){return this.getBarycoord(t,e,i,s,Gn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Gn.x),l.addScaledVector(o,Gn.y),l.addScaledVector(a,Gn.z),l)}static getInterpolatedAttribute(t,e,i,s,r,o){return bl.setScalar(0),Ml.setScalar(0),wl.setScalar(0),bl.fromBufferAttribute(t,e),Ml.fromBufferAttribute(t,i),wl.fromBufferAttribute(t,s),o.setScalar(0),o.addScaledVector(bl,r.x),o.addScaledVector(Ml,r.y),o.addScaledVector(wl,r.z),o}static isFrontFacing(t,e,i,s){return _n.subVectors(i,e),$n.subVectors(t,e),_n.cross($n).dot(s)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,s){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,i,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return _n.subVectors(this.c,this.b),$n.subVectors(this.a,this.b),_n.cross($n).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return n.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return n.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,s,r){return n.getInterpolation(t,this.a,this.b,this.c,e,i,s,r)}containsPoint(t){return n.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return n.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let i=this.a,s=this.b,r=this.c,o,a;ws.subVectors(s,i),Ss.subVectors(r,i),_l.subVectors(t,i);let l=ws.dot(_l),h=Ss.dot(_l);if(l<=0&&h<=0)return e.copy(i);vl.subVectors(t,s);let c=ws.dot(vl),u=Ss.dot(vl);if(c>=0&&u<=c)return e.copy(s);let p=l*u-c*h;if(p<=0&&l>=0&&c<=0)return o=l/(l-c),e.copy(i).addScaledVector(ws,o);yl.subVectors(t,r);let d=ws.dot(yl),g=Ss.dot(yl);if(g>=0&&d<=g)return e.copy(r);let x=d*h-l*g;if(x<=0&&h>=0&&g<=0)return a=h/(h-g),e.copy(i).addScaledVector(Ss,a);let m=c*g-d*u;if(m<=0&&u-c>=0&&d-g>=0)return lu.subVectors(r,s),a=(u-c)/(u-c+(d-g)),e.copy(s).addScaledVector(lu,a);let f=1/(m+x+p);return o=x*f,a=p*f,e.copy(i).addScaledVector(ws,o).addScaledVector(Ss,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},dp={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},fi={h:0,s:0,l:0},fo={h:0,s:0,l:0};Xt=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=We){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,ie.toWorkingColorSpace(this,e),this}setRGB(t,e,i,s=ie.workingColorSpace){return this.r=t,this.g=e,this.b=i,ie.toWorkingColorSpace(this,s),this}setHSL(t,e,i,s=ie.workingColorSpace){if(t=fh(t,1),e=Ie(e,0,1),i=Ie(i,0,1),e===0)this.r=this.g=this.b=i;else{let r=i<=.5?i*(1+e):i+e-i*e,o=2*i-r;this.r=Sl(o,r,t+1/3),this.g=Sl(o,r,t),this.b=Sl(o,r,t-1/3)}return ie.toWorkingColorSpace(this,s),this}setStyle(t,e=We){function i(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=We){let i=dp[t.toLowerCase()];return i!==void 0?this.setHex(i,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Zn(t.r),this.g=Zn(t.g),this.b=Zn(t.b),this}copyLinearToSRGB(t){return this.r=Ns(t.r),this.g=Ns(t.g),this.b=Ns(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=We){return ie.fromWorkingColorSpace(Ue.copy(this),t),Math.round(Ie(Ue.r*255,0,255))*65536+Math.round(Ie(Ue.g*255,0,255))*256+Math.round(Ie(Ue.b*255,0,255))}getHexString(t=We){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=ie.workingColorSpace){ie.fromWorkingColorSpace(Ue.copy(this),e);let i=Ue.r,s=Ue.g,r=Ue.b,o=Math.max(i,s,r),a=Math.min(i,s,r),l,h,c=(a+o)/2;if(a===o)l=0,h=0;else{let u=o-a;switch(h=c<=.5?u/(o+a):u/(2-o-a),o){case i:l=(s-r)/u+(s<r?6:0);break;case s:l=(r-i)/u+2;break;case r:l=(i-s)/u+4;break}l/=6}return t.h=l,t.s=h,t.l=c,t}getRGB(t,e=ie.workingColorSpace){return ie.fromWorkingColorSpace(Ue.copy(this),e),t.r=Ue.r,t.g=Ue.g,t.b=Ue.b,t}getStyle(t=We){ie.fromWorkingColorSpace(Ue.copy(this),t);let e=Ue.r,i=Ue.g,s=Ue.b;return t!==We?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(t,e,i){return this.getHSL(fi),this.setHSL(fi.h+t,fi.s+e,fi.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(fi),t.getHSL(fo);let i=Er(fi.h,fo.h,e),s=Er(fi.s,fo.s,e),r=Er(fi.l,fo.l,e);return this.setHSL(i,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*i+r[6]*s,this.g=r[1]*e+r[4]*i+r[7]*s,this.b=r[2]*e+r[5]*i+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ue=new Xt;Xt.NAMES=dp;Pg=0,bi=class extends Kn{static get type(){return"Material"}get type(){return this.constructor.type}set type(t){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Pg++}),this.uuid=Ys(),this.name="",this.blending=Is,this.side=yi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=zl,this.blendDst=Hl,this.blendEquation=$i,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Xt(0,0,0),this.blendAlpha=0,this.depthFunc=ks,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Gd,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ms,this.stencilZFail=ms,this.stencilZPass=ms,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let i=t[e];if(i===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==Is&&(i.blending=this.blending),this.side!==yi&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==zl&&(i.blendSrc=this.blendSrc),this.blendDst!==Hl&&(i.blendDst=this.blendDst),this.blendEquation!==$i&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==ks&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Gd&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==ms&&(i.stencilFail=this.stencilFail),this.stencilZFail!==ms&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==ms&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(e){let r=s(t.textures),o=s(t.images);r.length>0&&(i.textures=r),o.length>0&&(i.images=o)}return i}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,i=null;if(e!==null){let s=e.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=e[r].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}},Sn=class extends bi{static get type(){return"MeshBasicMaterial"}constructor(t){super(),this.isMeshBasicMaterial=!0,this.color=new Xt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Dn,this.combine=Zu,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},we=new F,mo=new Nt,Qe=class{constructor(t,e,i=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=Wd,this.updateRanges=[],this.gpuType=Xn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[i+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)mo.fromBufferAttribute(this,e),mo.applyMatrix3(t),this.setXY(e,mo.x,mo.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)we.fromBufferAttribute(this,e),we.applyMatrix3(t),this.setXYZ(e,we.x,we.y,we.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)we.fromBufferAttribute(this,e),we.applyMatrix4(t),this.setXYZ(e,we.x,we.y,we.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)we.fromBufferAttribute(this,e),we.applyNormalMatrix(t),this.setXYZ(e,we.x,we.y,we.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)we.fromBufferAttribute(this,e),we.transformDirection(t),this.setXYZ(e,we.x,we.y,we.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=Rs(i,this.array)),i}setComponent(t,e,i){return this.normalized&&(i=Be(i,this.array)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=Rs(e,this.array)),e}setX(t,e){return this.normalized&&(e=Be(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=Rs(e,this.array)),e}setY(t,e){return this.normalized&&(e=Be(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=Rs(e,this.array)),e}setZ(t,e){return this.normalized&&(e=Be(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=Rs(e,this.array)),e}setW(t,e){return this.normalized&&(e=Be(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=Be(e,this.array),i=Be(i,this.array)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,s){return t*=this.itemSize,this.normalized&&(e=Be(e,this.array),i=Be(i,this.array),s=Be(s,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this}setXYZW(t,e,i,s,r){return t*=this.itemSize,this.normalized&&(e=Be(e,this.array),i=Be(i,this.array),s=Be(s,this.array),r=Be(r,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Wd&&(t.usage=this.usage),t}},Go=class extends Qe{constructor(t,e,i){super(new Uint16Array(t),e,i)}},Wo=class extends Qe{constructor(t,e,i){super(new Uint32Array(t),e,i)}},ye=class extends Qe{constructor(t,e,i){super(new Float32Array(t),e,i)}},Ig=0,an=new ne,El=new Le,Es=new F,Je=new Ve,br=new Ve,Pe=new F,$e=class n extends Kn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Ig++}),this.uuid=Ys(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(hp(t)?Wo:Go)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let r=new Zt().getNormalMatrix(t);i.applyNormalMatrix(r),i.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return an.makeRotationFromQuaternion(t),this.applyMatrix4(an),this}rotateX(t){return an.makeRotationX(t),this.applyMatrix4(an),this}rotateY(t){return an.makeRotationY(t),this.applyMatrix4(an),this}rotateZ(t){return an.makeRotationZ(t),this.applyMatrix4(an),this}translate(t,e,i){return an.makeTranslation(t,e,i),this.applyMatrix4(an),this}scale(t,e,i){return an.makeScale(t,e,i),this.applyMatrix4(an),this}lookAt(t){return El.lookAt(t),El.updateMatrix(),this.applyMatrix4(El.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Es).negate(),this.translate(Es.x,Es.y,Es.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let s=0,r=t.length;s<r;s++){let o=t[s];i.push(o.x,o.y,o.z||0)}this.setAttribute("position",new ye(i,3))}else{for(let i=0,s=e.count;i<s;i++){let r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ve);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new F(-1/0,-1/0,-1/0),new F(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,s=e.length;i<s;i++){let r=e[i];Je.setFromBufferAttribute(r),this.morphTargetsRelative?(Pe.addVectors(this.boundingBox.min,Je.min),this.boundingBox.expandByPoint(Pe),Pe.addVectors(this.boundingBox.max,Je.max),this.boundingBox.expandByPoint(Pe)):(this.boundingBox.expandByPoint(Je.min),this.boundingBox.expandByPoint(Je.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Hs);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new F,1/0);return}if(t){let i=this.boundingSphere.center;if(Je.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){let a=e[r];br.setFromBufferAttribute(a),this.morphTargetsRelative?(Pe.addVectors(Je.min,br.min),Je.expandByPoint(Pe),Pe.addVectors(Je.max,br.max),Je.expandByPoint(Pe)):(Je.expandByPoint(br.min),Je.expandByPoint(br.max))}Je.getCenter(i);let s=0;for(let r=0,o=t.count;r<o;r++)Pe.fromBufferAttribute(t,r),s=Math.max(s,i.distanceToSquared(Pe));if(e)for(let r=0,o=e.length;r<o;r++){let a=e[r],l=this.morphTargetsRelative;for(let h=0,c=a.count;h<c;h++)Pe.fromBufferAttribute(a,h),l&&(Es.fromBufferAttribute(t,h),Pe.add(Es)),s=Math.max(s,i.distanceToSquared(Pe))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Qe(new Float32Array(4*i.count),4));let o=this.getAttribute("tangent"),a=[],l=[];for(let I=0;I<i.count;I++)a[I]=new F,l[I]=new F;let h=new F,c=new F,u=new F,p=new Nt,d=new Nt,g=new Nt,x=new F,m=new F;function f(I,v,_){h.fromBufferAttribute(i,I),c.fromBufferAttribute(i,v),u.fromBufferAttribute(i,_),p.fromBufferAttribute(r,I),d.fromBufferAttribute(r,v),g.fromBufferAttribute(r,_),c.sub(h),u.sub(h),d.sub(p),g.sub(p);let P=1/(d.x*g.y-g.x*d.y);isFinite(P)&&(x.copy(c).multiplyScalar(g.y).addScaledVector(u,-d.y).multiplyScalar(P),m.copy(u).multiplyScalar(d.x).addScaledVector(c,-g.x).multiplyScalar(P),a[I].add(x),a[v].add(x),a[_].add(x),l[I].add(m),l[v].add(m),l[_].add(m))}let w=this.groups;w.length===0&&(w=[{start:0,count:t.count}]);for(let I=0,v=w.length;I<v;++I){let _=w[I],P=_.start,U=_.count;for(let C=P,V=P+U;C<V;C+=3)f(t.getX(C+0),t.getX(C+1),t.getX(C+2))}let b=new F,M=new F,O=new F,E=new F;function R(I){O.fromBufferAttribute(s,I),E.copy(O);let v=a[I];b.copy(v),b.sub(O.multiplyScalar(O.dot(v))).normalize(),M.crossVectors(E,v);let P=M.dot(l[I])<0?-1:1;o.setXYZW(I,b.x,b.y,b.z,P)}for(let I=0,v=w.length;I<v;++I){let _=w[I],P=_.start,U=_.count;for(let C=P,V=P+U;C<V;C+=3)R(t.getX(C+0)),R(t.getX(C+1)),R(t.getX(C+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new Qe(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let p=0,d=i.count;p<d;p++)i.setXYZ(p,0,0,0);let s=new F,r=new F,o=new F,a=new F,l=new F,h=new F,c=new F,u=new F;if(t)for(let p=0,d=t.count;p<d;p+=3){let g=t.getX(p+0),x=t.getX(p+1),m=t.getX(p+2);s.fromBufferAttribute(e,g),r.fromBufferAttribute(e,x),o.fromBufferAttribute(e,m),c.subVectors(o,r),u.subVectors(s,r),c.cross(u),a.fromBufferAttribute(i,g),l.fromBufferAttribute(i,x),h.fromBufferAttribute(i,m),a.add(c),l.add(c),h.add(c),i.setXYZ(g,a.x,a.y,a.z),i.setXYZ(x,l.x,l.y,l.z),i.setXYZ(m,h.x,h.y,h.z)}else for(let p=0,d=e.count;p<d;p+=3)s.fromBufferAttribute(e,p+0),r.fromBufferAttribute(e,p+1),o.fromBufferAttribute(e,p+2),c.subVectors(o,r),u.subVectors(s,r),c.cross(u),i.setXYZ(p+0,c.x,c.y,c.z),i.setXYZ(p+1,c.x,c.y,c.z),i.setXYZ(p+2,c.x,c.y,c.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)Pe.fromBufferAttribute(t,e),Pe.normalize(),t.setXYZ(e,Pe.x,Pe.y,Pe.z)}toNonIndexed(){function t(a,l){let h=a.array,c=a.itemSize,u=a.normalized,p=new h.constructor(l.length*c),d=0,g=0;for(let x=0,m=l.length;x<m;x++){a.isInterleavedBufferAttribute?d=l[x]*a.data.stride+a.offset:d=l[x]*c;for(let f=0;f<c;f++)p[g++]=h[d++]}return new Qe(p,c,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new n,i=this.index.array,s=this.attributes;for(let a in s){let l=s[a],h=t(l,i);e.setAttribute(a,h)}let r=this.morphAttributes;for(let a in r){let l=[],h=r[a];for(let c=0,u=h.length;c<u;c++){let p=h[c],d=t(p,i);l.push(d)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let h=o[a];e.addGroup(h.start,h.count,h.materialIndex)}return e}toJSON(){let t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let l=this.parameters;for(let h in l)l[h]!==void 0&&(t[h]=l[h]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let l in i){let h=i[l];t.data.attributes[l]=h.toJSON(t.data)}let s={},r=!1;for(let l in this.morphAttributes){let h=this.morphAttributes[l],c=[];for(let u=0,p=h.length;u<p;u++){let d=h[u];c.push(d.toJSON(t.data))}c.length>0&&(s[l]=c,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone(e));let s=t.attributes;for(let h in s){let c=s[h];this.setAttribute(h,c.clone(e))}let r=t.morphAttributes;for(let h in r){let c=[],u=r[h];for(let p=0,d=u.length;p<d;p++)c.push(u[p].clone(e));this.morphAttributes[h]=c}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let h=0,c=o.length;h<c;h++){let u=o[h];this.addGroup(u.start,u.count,u.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},cu=new ne,Fi=new Yi,go=new Hs,hu=new F,xo=new F,_o=new F,vo=new F,Tl=new F,yo=new F,du=new F,bo=new F,xe=class extends Le{constructor(t=new $e,e=new Sn){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){let s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){let i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,o=i.morphTargetsRelative;e.fromBufferAttribute(s,t);let a=this.morphTargetInfluences;if(r&&a){yo.set(0,0,0);for(let l=0,h=r.length;l<h;l++){let c=a[l],u=r[l];c!==0&&(Tl.fromBufferAttribute(u,t),o?yo.addScaledVector(Tl,c):yo.addScaledVector(Tl.sub(e),c))}e.add(yo)}return e}raycast(t,e){let i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),go.copy(i.boundingSphere),go.applyMatrix4(r),Fi.copy(t.ray).recast(t.near),!(go.containsPoint(Fi.origin)===!1&&(Fi.intersectSphere(go,hu)===null||Fi.origin.distanceToSquared(hu)>(t.far-t.near)**2))&&(cu.copy(r).invert(),Fi.copy(t.ray).applyMatrix4(cu),!(i.boundingBox!==null&&Fi.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,e,Fi)))}_computeIntersections(t,e,i){let s,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,h=r.attributes.uv,c=r.attributes.uv1,u=r.attributes.normal,p=r.groups,d=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,x=p.length;g<x;g++){let m=p[g],f=o[m.materialIndex],w=Math.max(m.start,d.start),b=Math.min(a.count,Math.min(m.start+m.count,d.start+d.count));for(let M=w,O=b;M<O;M+=3){let E=a.getX(M),R=a.getX(M+1),I=a.getX(M+2);s=Mo(this,f,t,i,h,c,u,E,R,I),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,d.start),x=Math.min(a.count,d.start+d.count);for(let m=g,f=x;m<f;m+=3){let w=a.getX(m),b=a.getX(m+1),M=a.getX(m+2);s=Mo(this,o,t,i,h,c,u,w,b,M),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let g=0,x=p.length;g<x;g++){let m=p[g],f=o[m.materialIndex],w=Math.max(m.start,d.start),b=Math.min(l.count,Math.min(m.start+m.count,d.start+d.count));for(let M=w,O=b;M<O;M+=3){let E=M,R=M+1,I=M+2;s=Mo(this,f,t,i,h,c,u,E,R,I),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,d.start),x=Math.min(l.count,d.start+d.count);for(let m=g,f=x;m<f;m+=3){let w=m,b=m+1,M=m+2;s=Mo(this,o,t,i,h,c,u,w,b,M),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}};cn=class n extends $e{constructor(t=1,e=1,i=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:i,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],h=[],c=[],u=[],p=0,d=0;g("z","y","x",-1,-1,i,e,t,o,r,0),g("z","y","x",1,-1,i,e,-t,o,r,1),g("x","z","y",1,1,t,i,e,s,o,2),g("x","z","y",1,-1,t,i,-e,s,o,3),g("x","y","z",1,-1,t,e,i,s,r,4),g("x","y","z",-1,-1,t,e,-i,s,r,5),this.setIndex(l),this.setAttribute("position",new ye(h,3)),this.setAttribute("normal",new ye(c,3)),this.setAttribute("uv",new ye(u,2));function g(x,m,f,w,b,M,O,E,R,I,v){let _=M/R,P=O/I,U=M/2,C=O/2,V=E/2,$=R+1,z=I+1,K=0,G=0,lt=new F;for(let nt=0;nt<z;nt++){let mt=nt*P-C;for(let Ot=0;Ot<$;Ot++){let Wt=Ot*_-U;lt[x]=Wt*w,lt[m]=mt*b,lt[f]=V,h.push(lt.x,lt.y,lt.z),lt[x]=0,lt[m]=0,lt[f]=E>0?1:-1,c.push(lt.x,lt.y,lt.z),u.push(Ot/R),u.push(1-nt/I),K+=1}}for(let nt=0;nt<I;nt++)for(let mt=0;mt<R;mt++){let Ot=p+mt+$*nt,Wt=p+mt+$*(nt+1),Z=p+(mt+1)+$*(nt+1),ut=p+(mt+1)+$*nt;l.push(Ot,Wt,ut),l.push(Wt,Z,ut),G+=6}a.addGroup(d,G,v),d+=G,p+=K}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};Ng={clone:Vs,merge:ze},Ug=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,kg=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Nn=class extends bi{static get type(){return"ShaderMaterial"}constructor(t){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Ug,this.fragmentShader=kg,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Vs(t.uniforms),this.uniformsGroups=Dg(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?e.uniforms[s]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[s]={type:"m4",value:o.toArray()}:e.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let i={};for(let s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(e.extensions=i),e}},$s=class extends Le{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ne,this.projectionMatrix=new ne,this.projectionMatrixInverse=new ne,this.coordinateSystem=qn}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},mi=new F,uu=new Nt,pu=new Nt,He=class extends $s{constructor(t=50,e=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=Pr*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(Ds*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Pr*2*Math.atan(Math.tan(Ds*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,i){mi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(mi.x,mi.y).multiplyScalar(-t/mi.z),mi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(mi.x,mi.y).multiplyScalar(-t/mi.z)}getViewSize(t,e){return this.getViewBounds(t,uu,pu),e.subVectors(pu,uu)}setViewOffset(t,e,i,s,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(Ds*.5*this.fov)/this.zoom,i=2*e,s=this.aspect*i,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,h=o.fullHeight;r+=o.offsetX*s/l,e-=o.offsetY*i/h,s*=o.width/l,i*=o.height/h}let a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-i,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},Ts=-90,As=1,Rc=class extends Le{constructor(t,e,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new He(Ts,As,t,e);s.layers=this.layers,this.add(s);let r=new He(Ts,As,t,e);r.layers=this.layers,this.add(r);let o=new He(Ts,As,t,e);o.layers=this.layers,this.add(o);let a=new He(Ts,As,t,e);a.layers=this.layers,this.add(a);let l=new He(Ts,As,t,e);l.layers=this.layers,this.add(l);let h=new He(Ts,As,t,e);h.layers=this.layers,this.add(h)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[i,s,r,o,a,l]=e;for(let h of e)this.remove(h);if(t===qn)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===zo)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let h of e)this.add(h),h.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,h,c]=this.children,u=t.getRenderTarget(),p=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let x=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,t.setRenderTarget(i,0,s),t.render(e,r),t.setRenderTarget(i,1,s),t.render(e,o),t.setRenderTarget(i,2,s),t.render(e,a),t.setRenderTarget(i,3,s),t.render(e,l),t.setRenderTarget(i,4,s),t.render(e,h),i.texture.generateMipmaps=x,t.setRenderTarget(i,5,s),t.render(e,c),t.setRenderTarget(u,p,d),t.xr.enabled=g,i.texture.needsPMREMUpdate=!0}},Xo=class extends ln{constructor(t,e,i,s,r,o,a,l,h,c){t=t!==void 0?t:[],e=e!==void 0?e:Os,super(t,e,i,s,r,o,a,l,h,c),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},Pc=class extends Jn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let i={width:t,height:t,depth:1},s=[i,i,i,i,i,i];this.texture=new Xo(s,e.mapping,e.wrapS,e.wrapT,e.magFilter,e.minFilter,e.format,e.type,e.anisotropy,e.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=e.generateMipmaps!==void 0?e.generateMipmaps:!1,this.texture.minFilter=e.minFilter!==void 0?e.minFilter:Ln}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new cn(5,5,5),r=new Nn({name:"CubemapFromEquirect",uniforms:Vs(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:Xe,blending:_i});r.uniforms.tEquirect.value=e;let o=new xe(s,r),a=e.minFilter;return e.minFilter===Xi&&(e.minFilter=Ln),new Rc(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e,i,s){let r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,i,s);t.setRenderTarget(r)}},Al=new F,Og=new F,Fg=new Zt,vn=class{constructor(t=new F(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,i,s){return this.normal.set(t,e,i),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,i){let s=Al.subVectors(i,e).cross(Og.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let i=t.delta(Al),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(i,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return e<0&&i>0||i<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let i=e||Fg.getNormalMatrix(t),s=this.coplanarPoint(Al).applyMatrix4(t),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},Bi=new Hs,wo=new F,Zi=class{constructor(t=new vn,e=new vn,i=new vn,s=new vn,r=new vn,o=new vn){this.planes=[t,e,i,s,r,o]}set(t,e,i,s,r,o){let a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(i),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(t){let e=this.planes;for(let i=0;i<6;i++)e[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,e=qn){let i=this.planes,s=t.elements,r=s[0],o=s[1],a=s[2],l=s[3],h=s[4],c=s[5],u=s[6],p=s[7],d=s[8],g=s[9],x=s[10],m=s[11],f=s[12],w=s[13],b=s[14],M=s[15];if(i[0].setComponents(l-r,p-h,m-d,M-f).normalize(),i[1].setComponents(l+r,p+h,m+d,M+f).normalize(),i[2].setComponents(l+o,p+c,m+g,M+w).normalize(),i[3].setComponents(l-o,p-c,m-g,M-w).normalize(),i[4].setComponents(l-a,p-u,m-x,M-b).normalize(),e===qn)i[5].setComponents(l+a,p+u,m+x,M+b).normalize();else if(e===zo)i[5].setComponents(a,u,x,b).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Bi.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Bi.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Bi)}intersectsSprite(t){return Bi.center.set(0,0,0),Bi.radius=.7071067811865476,Bi.applyMatrix4(t.matrixWorld),this.intersectsSphere(Bi)}intersectsSphere(t){let e=this.planes,i=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let i=0;i<6;i++){let s=e[i];if(wo.x=s.normal.x>0?t.max.x:t.min.x,wo.y=s.normal.y>0?t.max.y:t.min.y,wo.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(wo)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let i=0;i<6;i++)if(e[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};qo=class n extends $e{constructor(t=1,e=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:i,heightSegments:s};let r=t/2,o=e/2,a=Math.floor(i),l=Math.floor(s),h=a+1,c=l+1,u=t/a,p=e/l,d=[],g=[],x=[],m=[];for(let f=0;f<c;f++){let w=f*p-o;for(let b=0;b<h;b++){let M=b*u-r;g.push(M,-w,0),x.push(0,0,1),m.push(b/a),m.push(1-f/l)}}for(let f=0;f<l;f++)for(let w=0;w<a;w++){let b=w+h*f,M=w+h*(f+1),O=w+1+h*(f+1),E=w+1+h*f;d.push(b,M,E),d.push(M,O,E)}this.setIndex(d),this.setAttribute("position",new ye(g,3)),this.setAttribute("normal",new ye(x,3)),this.setAttribute("uv",new ye(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.width,t.height,t.widthSegments,t.heightSegments)}},zg=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Hg=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Vg=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,$g=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Gg=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Wg=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Xg=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT )
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN )
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,qg=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Yg=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,Zg=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,jg=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Kg=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Jg=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Qg=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,t0=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,e0=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,n0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,i0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,s0=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,r0=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,o0=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,a0=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,l0=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,c0=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,h0=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,d0=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,u0=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,p0=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,f0=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,m0=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,g0="gl_FragColor = linearToOutputTexel( gl_FragColor );",x0=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,_0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,v0=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif

#endif`,y0=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,b0=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS

		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,M0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,w0=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,S0=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,E0=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,T0=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,A0=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,C0=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,R0=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,P0=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,I0=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,L0=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,D0=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,N0=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,U0=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,k0=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,O0=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,F0=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,B0=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,z0=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,H0=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,V0=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,$0=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,G0=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,W0=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,X0=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,q0=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Y0=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Z0=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,j0=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,K0=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,J0=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Q0=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,tx=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ex=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,nx=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ix=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,sx=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,rx=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ox=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ax=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,lx=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,cx=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,hx=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,dx=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,ux=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,px=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,fx=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,mx=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,gx=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,xx=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,_x=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,vx=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,yx=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,bx=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;

		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,Mx=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,wx=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Sx=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Ex=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Tx=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Ax=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Cx=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Rx=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Px=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Ix=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Lx=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Dx=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Nx=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;

				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;

				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;

		#else

			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );

		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Ux=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,kx=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Ox=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Fx=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Bx=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,zx=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Hx=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Vx=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,$x=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Gx=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Wx=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Xx=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,qx=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Yx=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,Zx=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,jx=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Kx=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Jx=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Qx=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,t_=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,e_=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,n_=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,i_=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,s_=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,r_=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,o_=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,a_=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,l_=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,c_=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,h_=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,d_=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,u_=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,p_=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,f_=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,m_=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,g_=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,x_=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,__=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,te={alphahash_fragment:zg,alphahash_pars_fragment:Hg,alphamap_fragment:Vg,alphamap_pars_fragment:$g,alphatest_fragment:Gg,alphatest_pars_fragment:Wg,aomap_fragment:Xg,aomap_pars_fragment:qg,batching_pars_vertex:Yg,batching_vertex:Zg,begin_vertex:jg,beginnormal_vertex:Kg,bsdfs:Jg,iridescence_fragment:Qg,bumpmap_pars_fragment:t0,clipping_planes_fragment:e0,clipping_planes_pars_fragment:n0,clipping_planes_pars_vertex:i0,clipping_planes_vertex:s0,color_fragment:r0,color_pars_fragment:o0,color_pars_vertex:a0,color_vertex:l0,common:c0,cube_uv_reflection_fragment:h0,defaultnormal_vertex:d0,displacementmap_pars_vertex:u0,displacementmap_vertex:p0,emissivemap_fragment:f0,emissivemap_pars_fragment:m0,colorspace_fragment:g0,colorspace_pars_fragment:x0,envmap_fragment:_0,envmap_common_pars_fragment:v0,envmap_pars_fragment:y0,envmap_pars_vertex:b0,envmap_physical_pars_fragment:L0,envmap_vertex:M0,fog_vertex:w0,fog_pars_vertex:S0,fog_fragment:E0,fog_pars_fragment:T0,gradientmap_pars_fragment:A0,lightmap_pars_fragment:C0,lights_lambert_fragment:R0,lights_lambert_pars_fragment:P0,lights_pars_begin:I0,lights_toon_fragment:D0,lights_toon_pars_fragment:N0,lights_phong_fragment:U0,lights_phong_pars_fragment:k0,lights_physical_fragment:O0,lights_physical_pars_fragment:F0,lights_fragment_begin:B0,lights_fragment_maps:z0,lights_fragment_end:H0,logdepthbuf_fragment:V0,logdepthbuf_pars_fragment:$0,logdepthbuf_pars_vertex:G0,logdepthbuf_vertex:W0,map_fragment:X0,map_pars_fragment:q0,map_particle_fragment:Y0,map_particle_pars_fragment:Z0,metalnessmap_fragment:j0,metalnessmap_pars_fragment:K0,morphinstance_vertex:J0,morphcolor_vertex:Q0,morphnormal_vertex:tx,morphtarget_pars_vertex:ex,morphtarget_vertex:nx,normal_fragment_begin:ix,normal_fragment_maps:sx,normal_pars_fragment:rx,normal_pars_vertex:ox,normal_vertex:ax,normalmap_pars_fragment:lx,clearcoat_normal_fragment_begin:cx,clearcoat_normal_fragment_maps:hx,clearcoat_pars_fragment:dx,iridescence_pars_fragment:ux,opaque_fragment:px,packing:fx,premultiplied_alpha_fragment:mx,project_vertex:gx,dithering_fragment:xx,dithering_pars_fragment:_x,roughnessmap_fragment:vx,roughnessmap_pars_fragment:yx,shadowmap_pars_fragment:bx,shadowmap_pars_vertex:Mx,shadowmap_vertex:wx,shadowmask_pars_fragment:Sx,skinbase_vertex:Ex,skinning_pars_vertex:Tx,skinning_vertex:Ax,skinnormal_vertex:Cx,specularmap_fragment:Rx,specularmap_pars_fragment:Px,tonemapping_fragment:Ix,tonemapping_pars_fragment:Lx,transmission_fragment:Dx,transmission_pars_fragment:Nx,uv_pars_fragment:Ux,uv_pars_vertex:kx,uv_vertex:Ox,worldpos_vertex:Fx,background_vert:Bx,background_frag:zx,backgroundCube_vert:Hx,backgroundCube_frag:Vx,cube_vert:$x,cube_frag:Gx,depth_vert:Wx,depth_frag:Xx,distanceRGBA_vert:qx,distanceRGBA_frag:Yx,equirect_vert:Zx,equirect_frag:jx,linedashed_vert:Kx,linedashed_frag:Jx,meshbasic_vert:Qx,meshbasic_frag:t_,meshlambert_vert:e_,meshlambert_frag:n_,meshmatcap_vert:i_,meshmatcap_frag:s_,meshnormal_vert:r_,meshnormal_frag:o_,meshphong_vert:a_,meshphong_frag:l_,meshphysical_vert:c_,meshphysical_frag:h_,meshtoon_vert:d_,meshtoon_frag:u_,points_vert:p_,points_frag:f_,shadow_vert:m_,shadow_frag:g_,sprite_vert:x_,sprite_frag:__},Lt={common:{diffuse:{value:new Xt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Zt},alphaMap:{value:null},alphaMapTransform:{value:new Zt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Zt}},envmap:{envMap:{value:null},envMapRotation:{value:new Zt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Zt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Zt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Zt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Zt},normalScale:{value:new Nt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Zt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Zt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Zt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Zt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Xt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Xt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Zt},alphaTest:{value:0},uvTransform:{value:new Zt}},sprite:{diffuse:{value:new Xt(16777215)},opacity:{value:1},center:{value:new Nt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Zt},alphaMap:{value:null},alphaMapTransform:{value:new Zt},alphaTest:{value:0}}},In={basic:{uniforms:ze([Lt.common,Lt.specularmap,Lt.envmap,Lt.aomap,Lt.lightmap,Lt.fog]),vertexShader:te.meshbasic_vert,fragmentShader:te.meshbasic_frag},lambert:{uniforms:ze([Lt.common,Lt.specularmap,Lt.envmap,Lt.aomap,Lt.lightmap,Lt.emissivemap,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,Lt.fog,Lt.lights,{emissive:{value:new Xt(0)}}]),vertexShader:te.meshlambert_vert,fragmentShader:te.meshlambert_frag},phong:{uniforms:ze([Lt.common,Lt.specularmap,Lt.envmap,Lt.aomap,Lt.lightmap,Lt.emissivemap,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,Lt.fog,Lt.lights,{emissive:{value:new Xt(0)},specular:{value:new Xt(1118481)},shininess:{value:30}}]),vertexShader:te.meshphong_vert,fragmentShader:te.meshphong_frag},standard:{uniforms:ze([Lt.common,Lt.envmap,Lt.aomap,Lt.lightmap,Lt.emissivemap,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,Lt.roughnessmap,Lt.metalnessmap,Lt.fog,Lt.lights,{emissive:{value:new Xt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:te.meshphysical_vert,fragmentShader:te.meshphysical_frag},toon:{uniforms:ze([Lt.common,Lt.aomap,Lt.lightmap,Lt.emissivemap,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,Lt.gradientmap,Lt.fog,Lt.lights,{emissive:{value:new Xt(0)}}]),vertexShader:te.meshtoon_vert,fragmentShader:te.meshtoon_frag},matcap:{uniforms:ze([Lt.common,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,Lt.fog,{matcap:{value:null}}]),vertexShader:te.meshmatcap_vert,fragmentShader:te.meshmatcap_frag},points:{uniforms:ze([Lt.points,Lt.fog]),vertexShader:te.points_vert,fragmentShader:te.points_frag},dashed:{uniforms:ze([Lt.common,Lt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:te.linedashed_vert,fragmentShader:te.linedashed_frag},depth:{uniforms:ze([Lt.common,Lt.displacementmap]),vertexShader:te.depth_vert,fragmentShader:te.depth_frag},normal:{uniforms:ze([Lt.common,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,{opacity:{value:1}}]),vertexShader:te.meshnormal_vert,fragmentShader:te.meshnormal_frag},sprite:{uniforms:ze([Lt.sprite,Lt.fog]),vertexShader:te.sprite_vert,fragmentShader:te.sprite_frag},background:{uniforms:{uvTransform:{value:new Zt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:te.background_vert,fragmentShader:te.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Zt}},vertexShader:te.backgroundCube_vert,fragmentShader:te.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:te.cube_vert,fragmentShader:te.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:te.equirect_vert,fragmentShader:te.equirect_frag},distanceRGBA:{uniforms:ze([Lt.common,Lt.displacementmap,{referencePosition:{value:new F},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:te.distanceRGBA_vert,fragmentShader:te.distanceRGBA_frag},shadow:{uniforms:ze([Lt.lights,Lt.fog,{color:{value:new Xt(0)},opacity:{value:1}}]),vertexShader:te.shadow_vert,fragmentShader:te.shadow_frag}};In.physical={uniforms:ze([In.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Zt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Zt},clearcoatNormalScale:{value:new Nt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Zt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Zt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Zt},sheen:{value:0},sheenColor:{value:new Xt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Zt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Zt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Zt},transmissionSamplerSize:{value:new Nt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Zt},attenuationDistance:{value:0},attenuationColor:{value:new Xt(0)},specularColor:{value:new Xt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Zt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Zt},anisotropyVector:{value:new Nt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Zt}}]),vertexShader:te.meshphysical_vert,fragmentShader:te.meshphysical_frag};So={r:0,b:0,g:0},zi=new Dn,v_=new ne;Yo=class extends $s{constructor(t=-1,e=1,i=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=i,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,i,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=i-t,o=i+t,a=s+e,l=s-e;if(this.view!==null&&this.view.enabled){let h=(this.right-this.left)/this.view.fullWidth/this.zoom,c=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=h*this.view.offsetX,o=r+h*this.view.width,a-=c*this.view.offsetY,l=a-c*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},Ps=4,fu=[.125,.215,.35,.446,.526,.582],Gi=20,Cl=new Yo,mu=new Xt,Rl=null,Pl=0,Il=0,Ll=!1,Vi=(1+Math.sqrt(5))/2,Cs=1/Vi,gu=[new F(-Vi,Cs,0),new F(Vi,Cs,0),new F(-Cs,0,Vi),new F(Cs,0,Vi),new F(0,Vi,-Cs),new F(0,Vi,Cs),new F(-1,1,-1),new F(1,1,-1),new F(-1,1,1),new F(1,1,1)],Zo=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,i=.1,s=100){Rl=this._renderer.getRenderTarget(),Pl=this._renderer.getActiveCubeFace(),Il=this._renderer.getActiveMipmapLevel(),Ll=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);let r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(t,i,s,r),e>0&&this._blur(r,0,0,e),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=vu(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=_u(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Rl,Pl,Il),this._renderer.xr.enabled=Ll,t.scissorTest=!1,Eo(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===Os||t.mapping===Fs?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Rl=this._renderer.getRenderTarget(),Pl=this._renderer.getActiveCubeFace(),Il=this._renderer.getActiveMipmapLevel(),Ll=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=e||this._allocateTargets();return this._textureToCubeUV(t,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,i={magFilter:Ln,minFilter:Ln,generateMipmaps:!1,type:Or,format:bn,colorSpace:qs,depthBuffer:!1},s=xu(t,e,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=xu(t,e,i);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=T_(r)),this._blurMaterial=A_(r,t,e)}return s}_compileMaterial(t){let e=new xe(this._lodPlanes[0],t);this._renderer.compile(e,Cl)}_sceneToCubeUV(t,e,i,s){let a=new He(90,1,e,i),l=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],c=this._renderer,u=c.autoClear,p=c.toneMapping;c.getClearColor(mu),c.toneMapping=vi,c.autoClear=!1;let d=new Sn({name:"PMREM.Background",side:Xe,depthWrite:!1,depthTest:!1}),g=new xe(new cn,d),x=!1,m=t.background;m?m.isColor&&(d.color.copy(m),t.background=null,x=!0):(d.color.copy(mu),x=!0);for(let f=0;f<6;f++){let w=f%3;w===0?(a.up.set(0,l[f],0),a.lookAt(h[f],0,0)):w===1?(a.up.set(0,0,l[f]),a.lookAt(0,h[f],0)):(a.up.set(0,l[f],0),a.lookAt(0,0,h[f]));let b=this._cubeSize;Eo(s,w*b,f>2?b:0,b,b),c.setRenderTarget(s),x&&c.render(g,a),c.render(t,a)}g.geometry.dispose(),g.material.dispose(),c.toneMapping=p,c.autoClear=u,t.background=m}_textureToCubeUV(t,e){let i=this._renderer,s=t.mapping===Os||t.mapping===Fs;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=vu()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=_u());let r=s?this._cubemapMaterial:this._equirectMaterial,o=new xe(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=t;let l=this._cubeSize;Eo(e,0,0,3*l,2*l),i.setRenderTarget(e),i.render(o,Cl)}_applyPMREM(t){let e=this._renderer,i=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=gu[(s-r-1)%gu.length];this._blur(t,r-1,r,o,a)}e.autoClear=i}_blur(t,e,i,s,r){let o=this._pingPongRenderTarget;this._halfBlur(t,o,e,i,s,"latitudinal",r),this._halfBlur(o,t,i,i,s,"longitudinal",r)}_halfBlur(t,e,i,s,r,o,a){let l=this._renderer,h=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let c=3,u=new xe(this._lodPlanes[s],h),p=h.uniforms,d=this._sizeLods[i]-1,g=isFinite(r)?Math.PI/(2*d):2*Math.PI/(2*Gi-1),x=r/g,m=isFinite(r)?1+Math.floor(c*x):Gi;m>Gi&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${Gi}`);let f=[],w=0;for(let R=0;R<Gi;++R){let I=R/x,v=Math.exp(-I*I/2);f.push(v),R===0?w+=v:R<m&&(w+=2*v)}for(let R=0;R<f.length;R++)f[R]=f[R]/w;p.envMap.value=t.texture,p.samples.value=m,p.weights.value=f,p.latitudinal.value=o==="latitudinal",a&&(p.poleAxis.value=a);let{_lodMax:b}=this;p.dTheta.value=g,p.mipInt.value=b-i;let M=this._sizeLods[s],O=3*M*(s>b-Ps?s-b+Ps:0),E=4*(this._cubeSize-M);Eo(e,O,E,3*M,2*M),l.setRenderTarget(e),l.render(u,Cl)}};jo=class extends ln{constructor(t,e,i,s,r,o,a,l,h,c=Ls){if(c!==Ls&&c!==zs)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&c===Ls&&(i=qi),i===void 0&&c===zs&&(i=Bs),super(null,s,r,o,a,l,c,i,h),this.isDepthTexture=!0,this.image={width:t,height:e},this.magFilter=a!==void 0?a:Mn,this.minFilter=l!==void 0?l:Mn,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},fp=new ln,yu=new jo(1,1),mp=new $o,gp=new Cc,xp=new Xo,bu=[],Mu=[],wu=new Float32Array(16),Su=new Float32Array(9),Eu=new Float32Array(4);Ic=class{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.setValue=tv(e.type)}},Lc=class{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=yv(e.type)}},Dc=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,i){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(t,e[a.id],i)}}},Dl=/(\w+)(\])?(\[|\.)?/g;Us=class{constructor(t,e){this.seq=[],this.map={};let i=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){let r=t.getActiveUniform(e,s),o=t.getUniformLocation(e,r.name);bv(r,o,this)}}setValue(t,e,i,s){let r=this.map[e];r!==void 0&&r.setValue(t,i,s)}setOptional(t,e,i){let s=e[i];s!==void 0&&this.setValue(t,i,s)}static upload(t,e,i,s){for(let r=0,o=e.length;r!==o;++r){let a=e[r],l=i[a.id];l.needsUpdate!==!1&&a.setValue(t,l.value,s)}}static seqWithValue(t,e){let i=[];for(let s=0,r=t.length;s!==r;++s){let o=t[s];o.id in e&&i.push(o)}return i}};Mv=37297,wv=0;Cu=new Zt;To=new F;Lv=/^[ \t]*#include +<([\w\d./]+)>/gm;Dv=new Map;Uv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;$v=0,Uc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,i=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(i),o=this._getShaderCacheForMaterial(t);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let i of e)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,i=e.get(t);return i===void 0&&(i=new Set,e.set(t,i)),i}_getShaderStage(t){let e=this.shaderCache,i=e.get(t);return i===void 0&&(i=new kc(t),e.set(t,i)),i}},kc=class{constructor(t){this.id=$v++,this.code=t,this.usedTimes=0}};jv=0;Oc=class extends bi{static get type(){return"MeshDepthMaterial"}constructor(t){super(),this.isMeshDepthMaterial=!0,this.depthPacking=Wm,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Fc=class extends bi{static get type(){return"MeshDistanceMaterial"}constructor(t){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}},ty=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,ey=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;iy={[Vl]:$l,[Gl]:ql,[Wl]:Yl,[ks]:Xl,[$l]:Vl,[ql]:Gl,[Yl]:Wl,[Xl]:ks};Bc=class extends He{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}},Yn=class extends Le{constructor(){super(),this.isGroup=!0,this.type="Group"}},ly={type:"move"},Tr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Yn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Yn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new F,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new F),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Yn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new F,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new F),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let i of t.hand.values())this._getHandJoint(e,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,i){let s=null,r=null,o=null,a=this._targetRay,l=this._grip,h=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(h&&t.hand){o=!0;for(let x of t.hand.values()){let m=e.getJointPose(x,i),f=this._getHandJoint(h,x);m!==null&&(f.matrix.fromArray(m.transform.matrix),f.matrix.decompose(f.position,f.rotation,f.scale),f.matrixWorldNeedsUpdate=!0,f.jointRadius=m.radius),f.visible=m!==null}let c=h.joints["index-finger-tip"],u=h.joints["thumb-tip"],p=c.position.distanceTo(u.position),d=.02,g=.005;h.inputState.pinching&&p>d+g?(h.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!h.inputState.pinching&&p<=d-g&&(h.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,i),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));a!==null&&(s=e.getPose(t.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(ly)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),h!==null&&(h.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let i=new Yn;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[e.jointName]=i,t.add(i)}return t.joints[e.jointName]}},cy=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,hy=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,zc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e,i){if(this.texture===null){let s=new ln,r=t.properties.get(s);r.__webglTexture=e.texture,(e.depthNear!=i.depthNear||e.depthFar!=i.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=s}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,i=new Nn({vertexShader:cy,fragmentShader:hy,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new xe(new qo(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Hc=class extends Kn{constructor(t,e){super();let i=this,s=null,r=1,o=null,a="local-floor",l=1,h=null,c=null,u=null,p=null,d=null,g=null,x=new zc,m=e.getContextAttributes(),f=null,w=null,b=[],M=[],O=new Nt,E=null,R=new He;R.viewport=new pe;let I=new He;I.viewport=new pe;let v=[R,I],_=new Bc,P=null,U=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Z){let ut=b[Z];return ut===void 0&&(ut=new Tr,b[Z]=ut),ut.getTargetRaySpace()},this.getControllerGrip=function(Z){let ut=b[Z];return ut===void 0&&(ut=new Tr,b[Z]=ut),ut.getGripSpace()},this.getHand=function(Z){let ut=b[Z];return ut===void 0&&(ut=new Tr,b[Z]=ut),ut.getHandSpace()};function C(Z){let ut=M.indexOf(Z.inputSource);if(ut===-1)return;let It=b[ut];It!==void 0&&(It.update(Z.inputSource,Z.frame,h||o),It.dispatchEvent({type:Z.type,data:Z.inputSource}))}function V(){s.removeEventListener("select",C),s.removeEventListener("selectstart",C),s.removeEventListener("selectend",C),s.removeEventListener("squeeze",C),s.removeEventListener("squeezestart",C),s.removeEventListener("squeezeend",C),s.removeEventListener("end",V),s.removeEventListener("inputsourceschange",$);for(let Z=0;Z<b.length;Z++){let ut=M[Z];ut!==null&&(M[Z]=null,b[Z].disconnect(ut))}P=null,U=null,x.reset(),t.setRenderTarget(f),d=null,p=null,u=null,s=null,w=null,Wt.stop(),i.isPresenting=!1,t.setPixelRatio(E),t.setSize(O.width,O.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Z){r=Z,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Z){a=Z,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return h||o},this.setReferenceSpace=function(Z){h=Z},this.getBaseLayer=function(){return p!==null?p:d},this.getBinding=function(){return u},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(Z){if(s=Z,s!==null){if(f=t.getRenderTarget(),s.addEventListener("select",C),s.addEventListener("selectstart",C),s.addEventListener("selectend",C),s.addEventListener("squeeze",C),s.addEventListener("squeezestart",C),s.addEventListener("squeezeend",C),s.addEventListener("end",V),s.addEventListener("inputsourceschange",$),m.xrCompatible!==!0&&await e.makeXRCompatible(),E=t.getPixelRatio(),t.getSize(O),s.renderState.layers===void 0){let ut={antialias:m.antialias,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(s,e,ut),s.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),w=new Jn(d.framebufferWidth,d.framebufferHeight,{format:bn,type:jn,colorSpace:t.outputColorSpace,stencilBuffer:m.stencil})}else{let ut=null,It=null,gt=null;m.depth&&(gt=m.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,ut=m.stencil?zs:Ls,It=m.stencil?Bs:qi);let rt={colorFormat:e.RGBA8,depthFormat:gt,scaleFactor:r};u=new XRWebGLBinding(s,e),p=u.createProjectionLayer(rt),s.updateRenderState({layers:[p]}),t.setPixelRatio(1),t.setSize(p.textureWidth,p.textureHeight,!1),w=new Jn(p.textureWidth,p.textureHeight,{format:bn,type:jn,depthTexture:new jo(p.textureWidth,p.textureHeight,It,void 0,void 0,void 0,void 0,void 0,void 0,ut),stencilBuffer:m.stencil,colorSpace:t.outputColorSpace,samples:m.antialias?4:0,resolveDepthBuffer:p.ignoreDepthValues===!1})}w.isXRRenderTarget=!0,this.setFoveation(l),h=null,o=await s.requestReferenceSpace(a),Wt.setContext(s),Wt.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return x.getDepthTexture()};function $(Z){for(let ut=0;ut<Z.removed.length;ut++){let It=Z.removed[ut],gt=M.indexOf(It);gt>=0&&(M[gt]=null,b[gt].disconnect(It))}for(let ut=0;ut<Z.added.length;ut++){let It=Z.added[ut],gt=M.indexOf(It);if(gt===-1){for(let pt=0;pt<b.length;pt++)if(pt>=M.length){M.push(It),gt=pt;break}else if(M[pt]===null){M[pt]=It,gt=pt;break}if(gt===-1)break}let rt=b[gt];rt&&rt.connect(It)}}let z=new F,K=new F;function G(Z,ut,It){z.setFromMatrixPosition(ut.matrixWorld),K.setFromMatrixPosition(It.matrixWorld);let gt=z.distanceTo(K),rt=ut.projectionMatrix.elements,pt=It.projectionMatrix.elements,ot=rt[14]/(rt[10]-1),xt=rt[14]/(rt[10]+1),ct=(rt[9]+1)/rt[5],Tt=(rt[9]-1)/rt[5],L=(rt[8]-1)/rt[0],At=(pt[8]+1)/pt[0],vt=ot*L,Ut=ot*At,ft=gt/(-L+At),Pt=ft*-L;if(ut.matrixWorld.decompose(Z.position,Z.quaternion,Z.scale),Z.translateX(Pt),Z.translateZ(ft),Z.matrixWorld.compose(Z.position,Z.quaternion,Z.scale),Z.matrixWorldInverse.copy(Z.matrixWorld).invert(),rt[10]===-1)Z.projectionMatrix.copy(ut.projectionMatrix),Z.projectionMatrixInverse.copy(ut.projectionMatrixInverse);else{let ht=ot+ft,A=xt+ft,y=vt-Pt,k=Ut+(gt-Pt),j=ct*xt/A*ht,Q=Tt*xt/A*ht;Z.projectionMatrix.makePerspective(y,k,j,Q,ht,A),Z.projectionMatrixInverse.copy(Z.projectionMatrix).invert()}}function lt(Z,ut){ut===null?Z.matrixWorld.copy(Z.matrix):Z.matrixWorld.multiplyMatrices(ut.matrixWorld,Z.matrix),Z.matrixWorldInverse.copy(Z.matrixWorld).invert()}this.updateCamera=function(Z){if(s===null)return;let ut=Z.near,It=Z.far;x.texture!==null&&(x.depthNear>0&&(ut=x.depthNear),x.depthFar>0&&(It=x.depthFar)),_.near=I.near=R.near=ut,_.far=I.far=R.far=It,(P!==_.near||U!==_.far)&&(s.updateRenderState({depthNear:_.near,depthFar:_.far}),P=_.near,U=_.far),R.layers.mask=Z.layers.mask|2,I.layers.mask=Z.layers.mask|4,_.layers.mask=R.layers.mask|I.layers.mask;let gt=Z.parent,rt=_.cameras;lt(_,gt);for(let pt=0;pt<rt.length;pt++)lt(rt[pt],gt);rt.length===2?G(_,R,I):_.projectionMatrix.copy(R.projectionMatrix),nt(Z,_,gt)};function nt(Z,ut,It){It===null?Z.matrix.copy(ut.matrixWorld):(Z.matrix.copy(It.matrixWorld),Z.matrix.invert(),Z.matrix.multiply(ut.matrixWorld)),Z.matrix.decompose(Z.position,Z.quaternion,Z.scale),Z.updateMatrixWorld(!0),Z.projectionMatrix.copy(ut.projectionMatrix),Z.projectionMatrixInverse.copy(ut.projectionMatrixInverse),Z.isPerspectiveCamera&&(Z.fov=Pr*2*Math.atan(1/Z.projectionMatrix.elements[5]),Z.zoom=1)}this.getCamera=function(){return _},this.getFoveation=function(){if(!(p===null&&d===null))return l},this.setFoveation=function(Z){l=Z,p!==null&&(p.fixedFoveation=Z),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=Z)},this.hasDepthSensing=function(){return x.texture!==null},this.getDepthSensingMesh=function(){return x.getMesh(_)};let mt=null;function Ot(Z,ut){if(c=ut.getViewerPose(h||o),g=ut,c!==null){let It=c.views;d!==null&&(t.setRenderTargetFramebuffer(w,d.framebuffer),t.setRenderTarget(w));let gt=!1;It.length!==_.cameras.length&&(_.cameras.length=0,gt=!0);for(let pt=0;pt<It.length;pt++){let ot=It[pt],xt=null;if(d!==null)xt=d.getViewport(ot);else{let Tt=u.getViewSubImage(p,ot);xt=Tt.viewport,pt===0&&(t.setRenderTargetTextures(w,Tt.colorTexture,p.ignoreDepthValues?void 0:Tt.depthStencilTexture),t.setRenderTarget(w))}let ct=v[pt];ct===void 0&&(ct=new He,ct.layers.enable(pt),ct.viewport=new pe,v[pt]=ct),ct.matrix.fromArray(ot.transform.matrix),ct.matrix.decompose(ct.position,ct.quaternion,ct.scale),ct.projectionMatrix.fromArray(ot.projectionMatrix),ct.projectionMatrixInverse.copy(ct.projectionMatrix).invert(),ct.viewport.set(xt.x,xt.y,xt.width,xt.height),pt===0&&(_.matrix.copy(ct.matrix),_.matrix.decompose(_.position,_.quaternion,_.scale)),gt===!0&&_.cameras.push(ct)}let rt=s.enabledFeatures;if(rt&&rt.includes("depth-sensing")){let pt=u.getDepthInformation(It[0]);pt&&pt.isValid&&pt.texture&&x.init(t,pt,s.renderState)}}for(let It=0;It<b.length;It++){let gt=M[It],rt=b[It];gt!==null&&rt!==void 0&&rt.update(gt,ut,h||o)}mt&&mt(Z,ut),ut.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:ut}),g=null}let Wt=new pp;Wt.setAnimationLoop(Ot),this.setAnimationLoop=function(Z){mt=Z},this.dispose=function(){}}},Hi=new Dn,dy=new ne;Ko=class{constructor(t={}){let{canvas:e=xg(),context:i=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:h=!1,powerPreference:c="default",failIfMajorPerformanceCaveat:u=!1,reverseDepthBuffer:p=!1}=t;this.isWebGLRenderer=!0;let d;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");d=i.getContextAttributes().alpha}else d=o;let g=new Uint32Array(4),x=new Int32Array(4),m=null,f=null,w=[],b=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=We,this.toneMapping=vi,this.toneMappingExposure=1;let M=this,O=!1,E=0,R=0,I=null,v=-1,_=null,P=new pe,U=new pe,C=null,V=new Xt(0),$=0,z=e.width,K=e.height,G=1,lt=null,nt=null,mt=new pe(0,0,z,K),Ot=new pe(0,0,z,K),Wt=!1,Z=new Zi,ut=!1,It=!1,gt=new ne,rt=new ne,pt=new F,ot=new pe,xt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ct=!1;function Tt(){return I===null?G:1}let L=i;function At(S,X){return e.getContext(S,X)}try{let S={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:h,powerPreference:c,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine","three.js r170"),e.addEventListener("webglcontextlost",st,!1),e.addEventListener("webglcontextrestored",yt,!1),e.addEventListener("webglcontextcreationerror",at,!1),L===null){let X="webgl2";if(L=At(X,S),L===null)throw At(X)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(S){throw console.error("THREE.WebGLRenderer: "+S.message),S}let vt,Ut,ft,Pt,ht,A,y,k,j,Q,J,Rt,Mt,Ct,qt,dt,_t,Bt,Yt,B,N,H,it,T;function Y(){vt=new R_(L),vt.init(),H=new ay(L,vt),Ut=new w_(L,vt,t,H),ft=new sy(L,vt),Ut.reverseDepthBuffer&&p&&ft.buffers.depth.setReversed(!0),Pt=new L_(L),ht=new Wv,A=new oy(L,vt,ft,ht,Ut,H,Pt),y=new E_(M),k=new C_(M),j=new Bg(L),it=new b_(L,j),Q=new P_(L,j,Pt,it),J=new N_(L,Q,j,Pt),Yt=new D_(L,Ut,A),dt=new S_(ht),Rt=new Gv(M,y,k,vt,Ut,it,dt),Mt=new uy(M,ht),Ct=new qv,qt=new Qv(vt),Bt=new y_(M,y,k,ft,J,d,l),_t=new ny(M,J,Ut),T=new py(L,Pt,Ut,ft),B=new M_(L,vt,Pt),N=new I_(L,vt,Pt),Pt.programs=Rt.programs,M.capabilities=Ut,M.extensions=vt,M.properties=ht,M.renderLists=Ct,M.shadowMap=_t,M.state=ft,M.info=Pt}Y();let W=new Hc(M,L);this.xr=W,this.getContext=function(){return L},this.getContextAttributes=function(){return L.getContextAttributes()},this.forceContextLoss=function(){let S=vt.get("WEBGL_lose_context");S&&S.loseContext()},this.forceContextRestore=function(){let S=vt.get("WEBGL_lose_context");S&&S.restoreContext()},this.getPixelRatio=function(){return G},this.setPixelRatio=function(S){S!==void 0&&(G=S,this.setSize(z,K,!1))},this.getSize=function(S){return S.set(z,K)},this.setSize=function(S,X,tt=!0){if(W.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}z=S,K=X,e.width=Math.floor(S*G),e.height=Math.floor(X*G),tt===!0&&(e.style.width=S+"px",e.style.height=X+"px"),this.setViewport(0,0,S,X)},this.getDrawingBufferSize=function(S){return S.set(z*G,K*G).floor()},this.setDrawingBufferSize=function(S,X,tt){z=S,K=X,G=tt,e.width=Math.floor(S*tt),e.height=Math.floor(X*tt),this.setViewport(0,0,S,X)},this.getCurrentViewport=function(S){return S.copy(P)},this.getViewport=function(S){return S.copy(mt)},this.setViewport=function(S,X,tt,et){S.isVector4?mt.set(S.x,S.y,S.z,S.w):mt.set(S,X,tt,et),ft.viewport(P.copy(mt).multiplyScalar(G).round())},this.getScissor=function(S){return S.copy(Ot)},this.setScissor=function(S,X,tt,et){S.isVector4?Ot.set(S.x,S.y,S.z,S.w):Ot.set(S,X,tt,et),ft.scissor(U.copy(Ot).multiplyScalar(G).round())},this.getScissorTest=function(){return Wt},this.setScissorTest=function(S){ft.setScissorTest(Wt=S)},this.setOpaqueSort=function(S){lt=S},this.setTransparentSort=function(S){nt=S},this.getClearColor=function(S){return S.copy(Bt.getClearColor())},this.setClearColor=function(){Bt.setClearColor.apply(Bt,arguments)},this.getClearAlpha=function(){return Bt.getClearAlpha()},this.setClearAlpha=function(){Bt.setClearAlpha.apply(Bt,arguments)},this.clear=function(S=!0,X=!0,tt=!0){let et=0;if(S){let q=!1;if(I!==null){let St=I.texture.format;q=St===ph||St===uh||St===dh}if(q){let St=I.texture.type,kt=St===jn||St===qi||St===Rr||St===Bs||St===ch||St===hh,zt=Bt.getClearColor(),Ht=Bt.getClearAlpha(),jt=zt.r,Qt=zt.g,Vt=zt.b;kt?(g[0]=jt,g[1]=Qt,g[2]=Vt,g[3]=Ht,L.clearBufferuiv(L.COLOR,0,g)):(x[0]=jt,x[1]=Qt,x[2]=Vt,x[3]=Ht,L.clearBufferiv(L.COLOR,0,x))}else et|=L.COLOR_BUFFER_BIT}X&&(et|=L.DEPTH_BUFFER_BIT),tt&&(et|=L.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),L.clear(et)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",st,!1),e.removeEventListener("webglcontextrestored",yt,!1),e.removeEventListener("webglcontextcreationerror",at,!1),Ct.dispose(),qt.dispose(),ht.dispose(),y.dispose(),k.dispose(),J.dispose(),it.dispose(),T.dispose(),Rt.dispose(),W.dispose(),W.removeEventListener("sessionstart",Qs),W.removeEventListener("sessionend",Wr),An.stop()};function st(S){S.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),O=!0}function yt(){console.log("THREE.WebGLRenderer: Context Restored."),O=!1;let S=Pt.autoReset,X=_t.enabled,tt=_t.autoUpdate,et=_t.needsUpdate,q=_t.type;Y(),Pt.autoReset=S,_t.enabled=X,_t.autoUpdate=tt,_t.needsUpdate=et,_t.type=q}function at(S){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",S.statusMessage)}function Dt(S){let X=S.target;X.removeEventListener("dispose",Dt),Kt(X)}function Kt(S){wt(S),ht.remove(S)}function wt(S){let X=ht.get(S).programs;X!==void 0&&(X.forEach(function(tt){Rt.releaseProgram(tt)}),S.isShaderMaterial&&Rt.releaseShaderCache(S))}this.renderBufferDirect=function(S,X,tt,et,q,St){X===null&&(X=xt);let kt=q.isMesh&&q.matrixWorld.determinant()<0,zt=Qp(S,X,tt,et,q);ft.setMaterial(et,kt);let Ht=tt.index,jt=1;if(et.wireframe===!0){if(Ht=Q.getWireframeAttribute(tt),Ht===void 0)return;jt=2}let Qt=tt.drawRange,Vt=tt.attributes.position,se=Qt.start*jt,ce=(Qt.start+Qt.count)*jt;St!==null&&(se=Math.max(se,St.start*jt),ce=Math.min(ce,(St.start+St.count)*jt)),Ht!==null?(se=Math.max(se,0),ce=Math.min(ce,Ht.count)):Vt!=null&&(se=Math.max(se,0),ce=Math.min(ce,Vt.count));let de=ce-se;if(de<0||de===1/0)return;it.setup(q,et,zt,tt,Ht);let Ge,re=B;if(Ht!==null&&(Ge=j.get(Ht),re=N,re.setIndex(Ge)),q.isMesh)et.wireframe===!0?(ft.setLineWidth(et.wireframeLinewidth*Tt()),re.setMode(L.LINES)):re.setMode(L.TRIANGLES);else if(q.isLine){let $t=et.linewidth;$t===void 0&&($t=1),ft.setLineWidth($t*Tt()),q.isLineSegments?re.setMode(L.LINES):q.isLineLoop?re.setMode(L.LINE_LOOP):re.setMode(L.LINE_STRIP)}else q.isPoints?re.setMode(L.POINTS):q.isSprite&&re.setMode(L.TRIANGLES);if(q.isBatchedMesh)if(q._multiDrawInstances!==null)re.renderMultiDrawInstances(q._multiDrawStarts,q._multiDrawCounts,q._multiDrawCount,q._multiDrawInstances);else if(vt.get("WEBGL_multi_draw"))re.renderMultiDraw(q._multiDrawStarts,q._multiDrawCounts,q._multiDrawCount);else{let $t=q._multiDrawStarts,On=q._multiDrawCounts,oe=q._multiDrawCount,dn=Ht?j.get(Ht).bytesPerElement:1,rs=ht.get(et).currentProgram.getUniforms();for(let Ze=0;Ze<oe;Ze++)rs.setValue(L,"_gl_DrawID",Ze),re.render($t[Ze]/dn,On[Ze])}else if(q.isInstancedMesh)re.renderInstances(se,de,q.count);else if(tt.isInstancedBufferGeometry){let $t=tt._maxInstanceCount!==void 0?tt._maxInstanceCount:1/0,On=Math.min(tt.instanceCount,$t);re.renderInstances(se,de,On)}else re.render(se,de)};function Ft(S,X,tt){S.transparent===!0&&S.side===yn&&S.forceSinglePass===!1?(S.side=Xe,S.needsUpdate=!0,Xr(S,X,tt),S.side=yi,S.needsUpdate=!0,Xr(S,X,tt),S.side=yn):Xr(S,X,tt)}this.compile=function(S,X,tt=null){tt===null&&(tt=S),f=qt.get(tt),f.init(X),b.push(f),tt.traverseVisible(function(q){q.isLight&&q.layers.test(X.layers)&&(f.pushLight(q),q.castShadow&&f.pushShadow(q))}),S!==tt&&S.traverseVisible(function(q){q.isLight&&q.layers.test(X.layers)&&(f.pushLight(q),q.castShadow&&f.pushShadow(q))}),f.setupLights();let et=new Set;return S.traverse(function(q){if(!(q.isMesh||q.isPoints||q.isLine||q.isSprite))return;let St=q.material;if(St)if(Array.isArray(St))for(let kt=0;kt<St.length;kt++){let zt=St[kt];Ft(zt,tt,q),et.add(zt)}else Ft(St,tt,q),et.add(St)}),b.pop(),f=null,et},this.compileAsync=function(S,X,tt=null){let et=this.compile(S,X,tt);return new Promise(q=>{function St(){if(et.forEach(function(kt){ht.get(kt).currentProgram.isReady()&&et.delete(kt)}),et.size===0){q(S);return}setTimeout(St,10)}vt.get("KHR_parallel_shader_compile")!==null?St():setTimeout(St,10)})};let Jt=null;function Ye(S){Jt&&Jt(S)}function Qs(){An.stop()}function Wr(){An.start()}let An=new pp;An.setAnimationLoop(Ye),typeof self<"u"&&An.setContext(self),this.setAnimationLoop=function(S){Jt=S,W.setAnimationLoop(S),S===null?An.stop():An.start()},W.addEventListener("sessionstart",Qs),W.addEventListener("sessionend",Wr),this.render=function(S,X){if(X!==void 0&&X.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(O===!0)return;if(S.matrixWorldAutoUpdate===!0&&S.updateMatrixWorld(),X.parent===null&&X.matrixWorldAutoUpdate===!0&&X.updateMatrixWorld(),W.enabled===!0&&W.isPresenting===!0&&(W.cameraAutoUpdate===!0&&W.updateCamera(X),X=W.getCamera()),S.isScene===!0&&S.onBeforeRender(M,S,X,I),f=qt.get(S,b.length),f.init(X),b.push(f),rt.multiplyMatrices(X.projectionMatrix,X.matrixWorldInverse),Z.setFromProjectionMatrix(rt),It=this.localClippingEnabled,ut=dt.init(this.clippingPlanes,It),m=Ct.get(S,w.length),m.init(),w.push(m),W.enabled===!0&&W.isPresenting===!0){let St=M.xr.getDepthSensingMesh();St!==null&&is(St,X,-1/0,M.sortObjects)}is(S,X,0,M.sortObjects),m.finish(),M.sortObjects===!0&&m.sort(lt,nt),ct=W.enabled===!1||W.isPresenting===!1||W.hasDepthSensing()===!1,ct&&Bt.addToRenderList(m,S),this.info.render.frame++,ut===!0&&dt.beginShadows();let tt=f.state.shadowsArray;_t.render(tt,S,X),ut===!0&&dt.endShadows(),this.info.autoReset===!0&&this.info.reset();let et=m.opaque,q=m.transmissive;if(f.setupLights(),X.isArrayCamera){let St=X.cameras;if(q.length>0)for(let kt=0,zt=St.length;kt<zt;kt++){let Ht=St[kt];ss(et,q,S,Ht)}ct&&Bt.render(S);for(let kt=0,zt=St.length;kt<zt;kt++){let Ht=St[kt];tr(m,S,Ht,Ht.viewport)}}else q.length>0&&ss(et,q,S,X),ct&&Bt.render(S),tr(m,S,X);I!==null&&(A.updateMultisampleRenderTarget(I),A.updateRenderTargetMipmap(I)),S.isScene===!0&&S.onAfterRender(M,S,X),it.resetDefaultState(),v=-1,_=null,b.pop(),b.length>0?(f=b[b.length-1],ut===!0&&dt.setGlobalState(M.clippingPlanes,f.state.camera)):f=null,w.pop(),w.length>0?m=w[w.length-1]:m=null};function is(S,X,tt,et){if(S.visible===!1)return;if(S.layers.test(X.layers)){if(S.isGroup)tt=S.renderOrder;else if(S.isLOD)S.autoUpdate===!0&&S.update(X);else if(S.isLight)f.pushLight(S),S.castShadow&&f.pushShadow(S);else if(S.isSprite){if(!S.frustumCulled||Z.intersectsSprite(S)){et&&ot.setFromMatrixPosition(S.matrixWorld).applyMatrix4(rt);let kt=J.update(S),zt=S.material;zt.visible&&m.push(S,kt,zt,tt,ot.z,null)}}else if((S.isMesh||S.isLine||S.isPoints)&&(!S.frustumCulled||Z.intersectsObject(S))){let kt=J.update(S),zt=S.material;if(et&&(S.boundingSphere!==void 0?(S.boundingSphere===null&&S.computeBoundingSphere(),ot.copy(S.boundingSphere.center)):(kt.boundingSphere===null&&kt.computeBoundingSphere(),ot.copy(kt.boundingSphere.center)),ot.applyMatrix4(S.matrixWorld).applyMatrix4(rt)),Array.isArray(zt)){let Ht=kt.groups;for(let jt=0,Qt=Ht.length;jt<Qt;jt++){let Vt=Ht[jt],se=zt[Vt.materialIndex];se&&se.visible&&m.push(S,kt,se,tt,ot.z,Vt)}}else zt.visible&&m.push(S,kt,zt,tt,ot.z,null)}}let St=S.children;for(let kt=0,zt=St.length;kt<zt;kt++)is(St[kt],X,tt,et)}function tr(S,X,tt,et){let q=S.opaque,St=S.transmissive,kt=S.transparent;f.setupLightsView(tt),ut===!0&&dt.setGlobalState(M.clippingPlanes,tt),et&&ft.viewport(P.copy(et)),q.length>0&&kn(q,X,tt),St.length>0&&kn(St,X,tt),kt.length>0&&kn(kt,X,tt),ft.buffers.depth.setTest(!0),ft.buffers.depth.setMask(!0),ft.buffers.color.setMask(!0),ft.setPolygonOffset(!1)}function ss(S,X,tt,et){if((tt.isScene===!0?tt.overrideMaterial:null)!==null)return;f.state.transmissionRenderTarget[et.id]===void 0&&(f.state.transmissionRenderTarget[et.id]=new Jn(1,1,{generateMipmaps:!0,type:vt.has("EXT_color_buffer_half_float")||vt.has("EXT_color_buffer_float")?Or:jn,minFilter:Xi,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:ie.workingColorSpace}));let St=f.state.transmissionRenderTarget[et.id],kt=et.viewport||P;St.setSize(kt.z,kt.w);let zt=M.getRenderTarget();M.setRenderTarget(St),M.getClearColor(V),$=M.getClearAlpha(),$<1&&M.setClearColor(16777215,.5),M.clear(),ct&&Bt.render(tt);let Ht=M.toneMapping;M.toneMapping=vi;let jt=et.viewport;if(et.viewport!==void 0&&(et.viewport=void 0),f.setupLightsView(et),ut===!0&&dt.setGlobalState(M.clippingPlanes,et),kn(S,tt,et),A.updateMultisampleRenderTarget(St),A.updateRenderTargetMipmap(St),vt.has("WEBGL_multisampled_render_to_texture")===!1){let Qt=!1;for(let Vt=0,se=X.length;Vt<se;Vt++){let ce=X[Vt],de=ce.object,Ge=ce.geometry,re=ce.material,$t=ce.group;if(re.side===yn&&de.layers.test(et.layers)){let On=re.side;re.side=Xe,re.needsUpdate=!0,Rh(de,tt,et,Ge,re,$t),re.side=On,re.needsUpdate=!0,Qt=!0}}Qt===!0&&(A.updateMultisampleRenderTarget(St),A.updateRenderTargetMipmap(St))}M.setRenderTarget(zt),M.setClearColor(V,$),jt!==void 0&&(et.viewport=jt),M.toneMapping=Ht}function kn(S,X,tt){let et=X.isScene===!0?X.overrideMaterial:null;for(let q=0,St=S.length;q<St;q++){let kt=S[q],zt=kt.object,Ht=kt.geometry,jt=et===null?kt.material:et,Qt=kt.group;zt.layers.test(tt.layers)&&Rh(zt,X,tt,Ht,jt,Qt)}}function Rh(S,X,tt,et,q,St){S.onBeforeRender(M,X,tt,et,q,St),S.modelViewMatrix.multiplyMatrices(tt.matrixWorldInverse,S.matrixWorld),S.normalMatrix.getNormalMatrix(S.modelViewMatrix),q.onBeforeRender(M,X,tt,et,S,St),q.transparent===!0&&q.side===yn&&q.forceSinglePass===!1?(q.side=Xe,q.needsUpdate=!0,M.renderBufferDirect(tt,X,et,q,S,St),q.side=yi,q.needsUpdate=!0,M.renderBufferDirect(tt,X,et,q,S,St),q.side=yn):M.renderBufferDirect(tt,X,et,q,S,St),S.onAfterRender(M,X,tt,et,q,St)}function Xr(S,X,tt){X.isScene!==!0&&(X=xt);let et=ht.get(S),q=f.state.lights,St=f.state.shadowsArray,kt=q.state.version,zt=Rt.getParameters(S,q.state,St,X,tt),Ht=Rt.getProgramCacheKey(zt),jt=et.programs;et.environment=S.isMeshStandardMaterial?X.environment:null,et.fog=X.fog,et.envMap=(S.isMeshStandardMaterial?k:y).get(S.envMap||et.environment),et.envMapRotation=et.environment!==null&&S.envMap===null?X.environmentRotation:S.envMapRotation,jt===void 0&&(S.addEventListener("dispose",Dt),jt=new Map,et.programs=jt);let Qt=jt.get(Ht);if(Qt!==void 0){if(et.currentProgram===Qt&&et.lightsStateVersion===kt)return Ih(S,zt),Qt}else zt.uniforms=Rt.getUniforms(S),S.onBeforeCompile(zt,M),Qt=Rt.acquireProgram(zt,Ht),jt.set(Ht,Qt),et.uniforms=zt.uniforms;let Vt=et.uniforms;return(!S.isShaderMaterial&&!S.isRawShaderMaterial||S.clipping===!0)&&(Vt.clippingPlanes=dt.uniform),Ih(S,zt),et.needsLights=ef(S),et.lightsStateVersion=kt,et.needsLights&&(Vt.ambientLightColor.value=q.state.ambient,Vt.lightProbe.value=q.state.probe,Vt.directionalLights.value=q.state.directional,Vt.directionalLightShadows.value=q.state.directionalShadow,Vt.spotLights.value=q.state.spot,Vt.spotLightShadows.value=q.state.spotShadow,Vt.rectAreaLights.value=q.state.rectArea,Vt.ltc_1.value=q.state.rectAreaLTC1,Vt.ltc_2.value=q.state.rectAreaLTC2,Vt.pointLights.value=q.state.point,Vt.pointLightShadows.value=q.state.pointShadow,Vt.hemisphereLights.value=q.state.hemi,Vt.directionalShadowMap.value=q.state.directionalShadowMap,Vt.directionalShadowMatrix.value=q.state.directionalShadowMatrix,Vt.spotShadowMap.value=q.state.spotShadowMap,Vt.spotLightMatrix.value=q.state.spotLightMatrix,Vt.spotLightMap.value=q.state.spotLightMap,Vt.pointShadowMap.value=q.state.pointShadowMap,Vt.pointShadowMatrix.value=q.state.pointShadowMatrix),et.currentProgram=Qt,et.uniformsList=null,Qt}function Ph(S){if(S.uniformsList===null){let X=S.currentProgram.getUniforms();S.uniformsList=Us.seqWithValue(X.seq,S.uniforms)}return S.uniformsList}function Ih(S,X){let tt=ht.get(S);tt.outputColorSpace=X.outputColorSpace,tt.batching=X.batching,tt.batchingColor=X.batchingColor,tt.instancing=X.instancing,tt.instancingColor=X.instancingColor,tt.instancingMorph=X.instancingMorph,tt.skinning=X.skinning,tt.morphTargets=X.morphTargets,tt.morphNormals=X.morphNormals,tt.morphColors=X.morphColors,tt.morphTargetsCount=X.morphTargetsCount,tt.numClippingPlanes=X.numClippingPlanes,tt.numIntersection=X.numClipIntersection,tt.vertexAlphas=X.vertexAlphas,tt.vertexTangents=X.vertexTangents,tt.toneMapping=X.toneMapping}function Qp(S,X,tt,et,q){X.isScene!==!0&&(X=xt),A.resetTextureUnits();let St=X.fog,kt=et.isMeshStandardMaterial?X.environment:null,zt=I===null?M.outputColorSpace:I.isXRRenderTarget===!0?I.texture.colorSpace:qs,Ht=(et.isMeshStandardMaterial?k:y).get(et.envMap||kt),jt=et.vertexColors===!0&&!!tt.attributes.color&&tt.attributes.color.itemSize===4,Qt=!!tt.attributes.tangent&&(!!et.normalMap||et.anisotropy>0),Vt=!!tt.morphAttributes.position,se=!!tt.morphAttributes.normal,ce=!!tt.morphAttributes.color,de=vi;et.toneMapped&&(I===null||I.isXRRenderTarget===!0)&&(de=M.toneMapping);let Ge=tt.morphAttributes.position||tt.morphAttributes.normal||tt.morphAttributes.color,re=Ge!==void 0?Ge.length:0,$t=ht.get(et),On=f.state.lights;if(ut===!0&&(It===!0||S!==_)){let en=S===_&&et.id===v;dt.setState(et,S,en)}let oe=!1;et.version===$t.__version?($t.needsLights&&$t.lightsStateVersion!==On.state.version||$t.outputColorSpace!==zt||q.isBatchedMesh&&$t.batching===!1||!q.isBatchedMesh&&$t.batching===!0||q.isBatchedMesh&&$t.batchingColor===!0&&q.colorTexture===null||q.isBatchedMesh&&$t.batchingColor===!1&&q.colorTexture!==null||q.isInstancedMesh&&$t.instancing===!1||!q.isInstancedMesh&&$t.instancing===!0||q.isSkinnedMesh&&$t.skinning===!1||!q.isSkinnedMesh&&$t.skinning===!0||q.isInstancedMesh&&$t.instancingColor===!0&&q.instanceColor===null||q.isInstancedMesh&&$t.instancingColor===!1&&q.instanceColor!==null||q.isInstancedMesh&&$t.instancingMorph===!0&&q.morphTexture===null||q.isInstancedMesh&&$t.instancingMorph===!1&&q.morphTexture!==null||$t.envMap!==Ht||et.fog===!0&&$t.fog!==St||$t.numClippingPlanes!==void 0&&($t.numClippingPlanes!==dt.numPlanes||$t.numIntersection!==dt.numIntersection)||$t.vertexAlphas!==jt||$t.vertexTangents!==Qt||$t.morphTargets!==Vt||$t.morphNormals!==se||$t.morphColors!==ce||$t.toneMapping!==de||$t.morphTargetsCount!==re)&&(oe=!0):(oe=!0,$t.__version=et.version);let dn=$t.currentProgram;oe===!0&&(dn=Xr(et,X,q));let rs=!1,Ze=!1,er=!1,ue=dn.getUniforms(),Cn=$t.uniforms;if(ft.useProgram(dn.program)&&(rs=!0,Ze=!0,er=!0),et.id!==v&&(v=et.id,Ze=!0),rs||_!==S){ft.buffers.depth.getReversed()?(gt.copy(S.projectionMatrix),vg(gt),yg(gt),ue.setValue(L,"projectionMatrix",gt)):ue.setValue(L,"projectionMatrix",S.projectionMatrix),ue.setValue(L,"viewMatrix",S.matrixWorldInverse);let ti=ue.map.cameraPosition;ti!==void 0&&ti.setValue(L,pt.setFromMatrixPosition(S.matrixWorld)),Ut.logarithmicDepthBuffer&&ue.setValue(L,"logDepthBufFC",2/(Math.log(S.far+1)/Math.LN2)),(et.isMeshPhongMaterial||et.isMeshToonMaterial||et.isMeshLambertMaterial||et.isMeshBasicMaterial||et.isMeshStandardMaterial||et.isShaderMaterial)&&ue.setValue(L,"isOrthographic",S.isOrthographicCamera===!0),_!==S&&(_=S,Ze=!0,er=!0)}if(q.isSkinnedMesh){ue.setOptional(L,q,"bindMatrix"),ue.setOptional(L,q,"bindMatrixInverse");let en=q.skeleton;en&&(en.boneTexture===null&&en.computeBoneTexture(),ue.setValue(L,"boneTexture",en.boneTexture,A))}q.isBatchedMesh&&(ue.setOptional(L,q,"batchingTexture"),ue.setValue(L,"batchingTexture",q._matricesTexture,A),ue.setOptional(L,q,"batchingIdTexture"),ue.setValue(L,"batchingIdTexture",q._indirectTexture,A),ue.setOptional(L,q,"batchingColorTexture"),q._colorsTexture!==null&&ue.setValue(L,"batchingColorTexture",q._colorsTexture,A));let nr=tt.morphAttributes;if((nr.position!==void 0||nr.normal!==void 0||nr.color!==void 0)&&Yt.update(q,tt,dn),(Ze||$t.receiveShadow!==q.receiveShadow)&&($t.receiveShadow=q.receiveShadow,ue.setValue(L,"receiveShadow",q.receiveShadow)),et.isMeshGouraudMaterial&&et.envMap!==null&&(Cn.envMap.value=Ht,Cn.flipEnvMap.value=Ht.isCubeTexture&&Ht.isRenderTargetTexture===!1?-1:1),et.isMeshStandardMaterial&&et.envMap===null&&X.environment!==null&&(Cn.envMapIntensity.value=X.environmentIntensity),Ze&&(ue.setValue(L,"toneMappingExposure",M.toneMappingExposure),$t.needsLights&&tf(Cn,er),St&&et.fog===!0&&Mt.refreshFogUniforms(Cn,St),Mt.refreshMaterialUniforms(Cn,et,G,K,f.state.transmissionRenderTarget[S.id]),Us.upload(L,Ph($t),Cn,A)),et.isShaderMaterial&&et.uniformsNeedUpdate===!0&&(Us.upload(L,Ph($t),Cn,A),et.uniformsNeedUpdate=!1),et.isSpriteMaterial&&ue.setValue(L,"center",q.center),ue.setValue(L,"modelViewMatrix",q.modelViewMatrix),ue.setValue(L,"normalMatrix",q.normalMatrix),ue.setValue(L,"modelMatrix",q.matrixWorld),et.isShaderMaterial||et.isRawShaderMaterial){let en=et.uniformsGroups;for(let ti=0,ei=en.length;ti<ei;ti++){let Lh=en[ti];T.update(Lh,dn),T.bind(Lh,dn)}}return dn}function tf(S,X){S.ambientLightColor.needsUpdate=X,S.lightProbe.needsUpdate=X,S.directionalLights.needsUpdate=X,S.directionalLightShadows.needsUpdate=X,S.pointLights.needsUpdate=X,S.pointLightShadows.needsUpdate=X,S.spotLights.needsUpdate=X,S.spotLightShadows.needsUpdate=X,S.rectAreaLights.needsUpdate=X,S.hemisphereLights.needsUpdate=X}function ef(S){return S.isMeshLambertMaterial||S.isMeshToonMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isShadowMaterial||S.isShaderMaterial&&S.lights===!0}this.getActiveCubeFace=function(){return E},this.getActiveMipmapLevel=function(){return R},this.getRenderTarget=function(){return I},this.setRenderTargetTextures=function(S,X,tt){ht.get(S.texture).__webglTexture=X,ht.get(S.depthTexture).__webglTexture=tt;let et=ht.get(S);et.__hasExternalTextures=!0,et.__autoAllocateDepthBuffer=tt===void 0,et.__autoAllocateDepthBuffer||vt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),et.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(S,X){let tt=ht.get(S);tt.__webglFramebuffer=X,tt.__useDefaultFramebuffer=X===void 0},this.setRenderTarget=function(S,X=0,tt=0){I=S,E=X,R=tt;let et=!0,q=null,St=!1,kt=!1;if(S){let Ht=ht.get(S);if(Ht.__useDefaultFramebuffer!==void 0)ft.bindFramebuffer(L.FRAMEBUFFER,null),et=!1;else if(Ht.__webglFramebuffer===void 0)A.setupRenderTarget(S);else if(Ht.__hasExternalTextures)A.rebindTextures(S,ht.get(S.texture).__webglTexture,ht.get(S.depthTexture).__webglTexture);else if(S.depthBuffer){let Vt=S.depthTexture;if(Ht.__boundDepthTexture!==Vt){if(Vt!==null&&ht.has(Vt)&&(S.width!==Vt.image.width||S.height!==Vt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");A.setupDepthRenderbuffer(S)}}let jt=S.texture;(jt.isData3DTexture||jt.isDataArrayTexture||jt.isCompressedArrayTexture)&&(kt=!0);let Qt=ht.get(S).__webglFramebuffer;S.isWebGLCubeRenderTarget?(Array.isArray(Qt[X])?q=Qt[X][tt]:q=Qt[X],St=!0):S.samples>0&&A.useMultisampledRTT(S)===!1?q=ht.get(S).__webglMultisampledFramebuffer:Array.isArray(Qt)?q=Qt[tt]:q=Qt,P.copy(S.viewport),U.copy(S.scissor),C=S.scissorTest}else P.copy(mt).multiplyScalar(G).floor(),U.copy(Ot).multiplyScalar(G).floor(),C=Wt;if(ft.bindFramebuffer(L.FRAMEBUFFER,q)&&et&&ft.drawBuffers(S,q),ft.viewport(P),ft.scissor(U),ft.setScissorTest(C),St){let Ht=ht.get(S.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_CUBE_MAP_POSITIVE_X+X,Ht.__webglTexture,tt)}else if(kt){let Ht=ht.get(S.texture),jt=X||0;L.framebufferTextureLayer(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,Ht.__webglTexture,tt||0,jt)}v=-1},this.readRenderTargetPixels=function(S,X,tt,et,q,St,kt){if(!(S&&S.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let zt=ht.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&kt!==void 0&&(zt=zt[kt]),zt){ft.bindFramebuffer(L.FRAMEBUFFER,zt);try{let Ht=S.texture,jt=Ht.format,Qt=Ht.type;if(!Ut.textureFormatReadable(jt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Ut.textureTypeReadable(Qt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}X>=0&&X<=S.width-et&&tt>=0&&tt<=S.height-q&&L.readPixels(X,tt,et,q,H.convert(jt),H.convert(Qt),St)}finally{let Ht=I!==null?ht.get(I).__webglFramebuffer:null;ft.bindFramebuffer(L.FRAMEBUFFER,Ht)}}},this.readRenderTargetPixelsAsync=async function(S,X,tt,et,q,St,kt){if(!(S&&S.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let zt=ht.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&kt!==void 0&&(zt=zt[kt]),zt){let Ht=S.texture,jt=Ht.format,Qt=Ht.type;if(!Ut.textureFormatReadable(jt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Ut.textureTypeReadable(Qt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(X>=0&&X<=S.width-et&&tt>=0&&tt<=S.height-q){ft.bindFramebuffer(L.FRAMEBUFFER,zt);let Vt=L.createBuffer();L.bindBuffer(L.PIXEL_PACK_BUFFER,Vt),L.bufferData(L.PIXEL_PACK_BUFFER,St.byteLength,L.STREAM_READ),L.readPixels(X,tt,et,q,H.convert(jt),H.convert(Qt),0);let se=I!==null?ht.get(I).__webglFramebuffer:null;ft.bindFramebuffer(L.FRAMEBUFFER,se);let ce=L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE,0);return L.flush(),await _g(L,ce,4),L.bindBuffer(L.PIXEL_PACK_BUFFER,Vt),L.getBufferSubData(L.PIXEL_PACK_BUFFER,0,St),L.deleteBuffer(Vt),L.deleteSync(ce),St}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(S,X=null,tt=0){S.isTexture!==!0&&(wr("WebGLRenderer: copyFramebufferToTexture function signature has changed."),X=arguments[0]||null,S=arguments[1]);let et=Math.pow(2,-tt),q=Math.floor(S.image.width*et),St=Math.floor(S.image.height*et),kt=X!==null?X.x:0,zt=X!==null?X.y:0;A.setTexture2D(S,0),L.copyTexSubImage2D(L.TEXTURE_2D,tt,0,0,kt,zt,q,St),ft.unbindTexture()},this.copyTextureToTexture=function(S,X,tt=null,et=null,q=0){S.isTexture!==!0&&(wr("WebGLRenderer: copyTextureToTexture function signature has changed."),et=arguments[0]||null,S=arguments[1],X=arguments[2],q=arguments[3]||0,tt=null);let St,kt,zt,Ht,jt,Qt,Vt,se,ce,de=S.isCompressedTexture?S.mipmaps[q]:S.image;tt!==null?(St=tt.max.x-tt.min.x,kt=tt.max.y-tt.min.y,zt=tt.isBox3?tt.max.z-tt.min.z:1,Ht=tt.min.x,jt=tt.min.y,Qt=tt.isBox3?tt.min.z:0):(St=de.width,kt=de.height,zt=de.depth||1,Ht=0,jt=0,Qt=0),et!==null?(Vt=et.x,se=et.y,ce=et.z):(Vt=0,se=0,ce=0);let Ge=H.convert(X.format),re=H.convert(X.type),$t;X.isData3DTexture?(A.setTexture3D(X,0),$t=L.TEXTURE_3D):X.isDataArrayTexture||X.isCompressedArrayTexture?(A.setTexture2DArray(X,0),$t=L.TEXTURE_2D_ARRAY):(A.setTexture2D(X,0),$t=L.TEXTURE_2D),L.pixelStorei(L.UNPACK_FLIP_Y_WEBGL,X.flipY),L.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL,X.premultiplyAlpha),L.pixelStorei(L.UNPACK_ALIGNMENT,X.unpackAlignment);let On=L.getParameter(L.UNPACK_ROW_LENGTH),oe=L.getParameter(L.UNPACK_IMAGE_HEIGHT),dn=L.getParameter(L.UNPACK_SKIP_PIXELS),rs=L.getParameter(L.UNPACK_SKIP_ROWS),Ze=L.getParameter(L.UNPACK_SKIP_IMAGES);L.pixelStorei(L.UNPACK_ROW_LENGTH,de.width),L.pixelStorei(L.UNPACK_IMAGE_HEIGHT,de.height),L.pixelStorei(L.UNPACK_SKIP_PIXELS,Ht),L.pixelStorei(L.UNPACK_SKIP_ROWS,jt),L.pixelStorei(L.UNPACK_SKIP_IMAGES,Qt);let er=S.isDataArrayTexture||S.isData3DTexture,ue=X.isDataArrayTexture||X.isData3DTexture;if(S.isRenderTargetTexture||S.isDepthTexture){let Cn=ht.get(S),nr=ht.get(X),en=ht.get(Cn.__renderTarget),ti=ht.get(nr.__renderTarget);ft.bindFramebuffer(L.READ_FRAMEBUFFER,en.__webglFramebuffer),ft.bindFramebuffer(L.DRAW_FRAMEBUFFER,ti.__webglFramebuffer);for(let ei=0;ei<zt;ei++)er&&L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,ht.get(S).__webglTexture,q,Qt+ei),S.isDepthTexture?(ue&&L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,ht.get(X).__webglTexture,q,ce+ei),L.blitFramebuffer(Ht,jt,St,kt,Vt,se,St,kt,L.DEPTH_BUFFER_BIT,L.NEAREST)):ue?L.copyTexSubImage3D($t,q,Vt,se,ce+ei,Ht,jt,St,kt):L.copyTexSubImage2D($t,q,Vt,se,ce+ei,Ht,jt,St,kt);ft.bindFramebuffer(L.READ_FRAMEBUFFER,null),ft.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else ue?S.isDataTexture||S.isData3DTexture?L.texSubImage3D($t,q,Vt,se,ce,St,kt,zt,Ge,re,de.data):X.isCompressedArrayTexture?L.compressedTexSubImage3D($t,q,Vt,se,ce,St,kt,zt,Ge,de.data):L.texSubImage3D($t,q,Vt,se,ce,St,kt,zt,Ge,re,de):S.isDataTexture?L.texSubImage2D(L.TEXTURE_2D,q,Vt,se,St,kt,Ge,re,de.data):S.isCompressedTexture?L.compressedTexSubImage2D(L.TEXTURE_2D,q,Vt,se,de.width,de.height,Ge,de.data):L.texSubImage2D(L.TEXTURE_2D,q,Vt,se,St,kt,Ge,re,de);L.pixelStorei(L.UNPACK_ROW_LENGTH,On),L.pixelStorei(L.UNPACK_IMAGE_HEIGHT,oe),L.pixelStorei(L.UNPACK_SKIP_PIXELS,dn),L.pixelStorei(L.UNPACK_SKIP_ROWS,rs),L.pixelStorei(L.UNPACK_SKIP_IMAGES,Ze),q===0&&X.generateMipmaps&&L.generateMipmap($t),ft.unbindTexture()},this.copyTextureToTexture3D=function(S,X,tt=null,et=null,q=0){return S.isTexture!==!0&&(wr("WebGLRenderer: copyTextureToTexture3D function signature has changed."),tt=arguments[0]||null,et=arguments[1]||null,S=arguments[2],X=arguments[3],q=arguments[4]||0),wr('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(S,X,tt,et,q)},this.initRenderTarget=function(S){ht.get(S).__webglFramebuffer===void 0&&A.setupRenderTarget(S)},this.initTexture=function(S){S.isCubeTexture?A.setTextureCube(S,0):S.isData3DTexture?A.setTexture3D(S,0):S.isDataArrayTexture||S.isCompressedArrayTexture?A.setTexture2DArray(S,0):A.setTexture2D(S,0),ft.unbindTexture()},this.resetState=function(){E=0,R=0,I=null,ft.reset(),it.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return qn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorspace=ie._getDrawingBufferColorSpace(t),e.unpackColorSpace=ie._getUnpackColorSpace()}},Jo=class extends Le{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Dn,this.environmentIntensity=1,this.environmentRotation=new Dn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}},Mi=class extends bi{static get type(){return"LineBasicMaterial"}constructor(t){super(),this.isLineBasicMaterial=!0,this.color=new Xt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}},Qo=new F,ta=new F,Fu=new ne,Mr=new Yi,Ao=new Hs,Nl=new F,Bu=new F,Lr=class extends Le{constructor(t=new $e,e=new Mi){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,i=[0];for(let s=1,r=e.count;s<r;s++)Qo.fromBufferAttribute(e,s-1),ta.fromBufferAttribute(e,s),i[s]=i[s-1],i[s]+=Qo.distanceTo(ta);t.setAttribute("lineDistance",new ye(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,e){let i=this.geometry,s=this.matrixWorld,r=t.params.Line.threshold,o=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),Ao.copy(i.boundingSphere),Ao.applyMatrix4(s),Ao.radius+=r,t.ray.intersectsSphere(Ao)===!1)return;Fu.copy(s).invert(),Mr.copy(t.ray).applyMatrix4(Fu);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,h=this.isLineSegments?2:1,c=i.index,p=i.attributes.position;if(c!==null){let d=Math.max(0,o.start),g=Math.min(c.count,o.start+o.count);for(let x=d,m=g-1;x<m;x+=h){let f=c.getX(x),w=c.getX(x+1),b=Co(this,t,Mr,l,f,w);b&&e.push(b)}if(this.isLineLoop){let x=c.getX(g-1),m=c.getX(d),f=Co(this,t,Mr,l,x,m);f&&e.push(f)}}else{let d=Math.max(0,o.start),g=Math.min(p.count,o.start+o.count);for(let x=d,m=g-1;x<m;x+=h){let f=Co(this,t,Mr,l,x,x+1);f&&e.push(f)}if(this.isLineLoop){let x=Co(this,t,Mr,l,g-1,d);x&&e.push(x)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){let s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};zu=new F,Hu=new F,Gs=class extends Lr{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,i=[];for(let s=0,r=e.count;s<r;s+=2)zu.fromBufferAttribute(e,s),Hu.fromBufferAttribute(e,s+1),i[s]=s===0?0:i[s-1],i[s+1]=i[s]+zu.distanceTo(Hu);t.setAttribute("lineDistance",new ye(i,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}},En=class{constructor(){this.type="Curve",this.arcLengthDivisions=200}getPoint(){return console.warn("THREE.Curve: .getPoint() not implemented."),null}getPointAt(t,e){let i=this.getUtoTmapping(t);return this.getPoint(i,e)}getPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPoint(i/t));return e}getSpacedPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPointAt(i/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],i,s=this.getPoint(0),r=0;e.push(0);for(let o=1;o<=t;o++)i=this.getPoint(o/t),r+=i.distanceTo(s),e.push(r),s=i;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e){let i=this.getLengths(),s=0,r=i.length,o;e?o=e:o=t*i[r-1];let a=0,l=r-1,h;for(;a<=l;)if(s=Math.floor(a+(l-a)/2),h=i[s]-o,h<0)a=s+1;else if(h>0)l=s-1;else{l=s;break}if(s=l,i[s]===o)return s/(r-1);let c=i[s],p=i[s+1]-c,d=(o-c)/p;return(s+d)/(r-1)}getTangent(t,e){let s=t-1e-4,r=t+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),l=e||(o.isVector2?new Nt:new F);return l.copy(a).sub(o).normalize(),l}getTangentAt(t,e){let i=this.getUtoTmapping(t);return this.getTangent(i,e)}computeFrenetFrames(t,e){let i=new F,s=[],r=[],o=[],a=new F,l=new ne;for(let d=0;d<=t;d++){let g=d/t;s[d]=this.getTangentAt(g,new F)}r[0]=new F,o[0]=new F;let h=Number.MAX_VALUE,c=Math.abs(s[0].x),u=Math.abs(s[0].y),p=Math.abs(s[0].z);c<=h&&(h=c,i.set(1,0,0)),u<=h&&(h=u,i.set(0,1,0)),p<=h&&i.set(0,0,1),a.crossVectors(s[0],i).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let d=1;d<=t;d++){if(r[d]=r[d-1].clone(),o[d]=o[d-1].clone(),a.crossVectors(s[d-1],s[d]),a.length()>Number.EPSILON){a.normalize();let g=Math.acos(Ie(s[d-1].dot(s[d]),-1,1));r[d].applyMatrix4(l.makeRotationAxis(a,g))}o[d].crossVectors(s[d],r[d])}if(e===!0){let d=Math.acos(Ie(r[0].dot(r[t]),-1,1));d/=t,s[0].dot(a.crossVectors(r[0],r[t]))>0&&(d=-d);for(let g=1;g<=t;g++)r[g].applyMatrix4(l.makeRotationAxis(s[g],d*g)),o[g].crossVectors(s[g],r[g])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){let t={metadata:{version:4.6,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}},ea=class extends En{constructor(t=0,e=0,i=1,s=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=i,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(t,e=new Nt){let i=e,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+t*r,l=this.aX+this.xRadius*Math.cos(a),h=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let c=Math.cos(this.aRotation),u=Math.sin(this.aRotation),p=l-this.aX,d=h-this.aY;l=p*c-d*u+this.aX,h=p*u+d*c+this.aY}return i.set(l,h)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){let t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}},Vc=class extends ea{constructor(t,e,i,s,r,o){super(t,e,i,i,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};Ro=new F,Ul=new gh,kl=new gh,Ol=new gh,Ws=class extends En{constructor(t=[],e=!1,i="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=i,this.tension=s}getPoint(t,e=new F){let i=e,s=this.points,r=s.length,o=(r-(this.closed?0:1))*t,a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let h,c;this.closed||a>0?h=s[(a-1)%r]:(Ro.subVectors(s[0],s[1]).add(s[0]),h=Ro);let u=s[a%r],p=s[(a+1)%r];if(this.closed||a+2<r?c=s[(a+2)%r]:(Ro.subVectors(s[r-1],s[r-2]).add(s[r-1]),c=Ro),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,g=Math.pow(h.distanceToSquared(u),d),x=Math.pow(u.distanceToSquared(p),d),m=Math.pow(p.distanceToSquared(c),d);x<1e-4&&(x=1),g<1e-4&&(g=x),m<1e-4&&(m=x),Ul.initNonuniformCatmullRom(h.x,u.x,p.x,c.x,g,x,m),kl.initNonuniformCatmullRom(h.y,u.y,p.y,c.y,g,x,m),Ol.initNonuniformCatmullRom(h.z,u.z,p.z,c.z,g,x,m)}else this.curveType==="catmullrom"&&(Ul.initCatmullRom(h.x,u.x,p.x,c.x,this.tension),kl.initCatmullRom(h.y,u.y,p.y,c.y,this.tension),Ol.initCatmullRom(h.z,u.z,p.z,c.z,this.tension));return i.set(Ul.calc(l),kl.calc(l),Ol.calc(l)),i}copy(t){super.copy(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let s=t.points[e];this.points.push(s.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,i=this.points.length;e<i;e++){let s=this.points[e];t.points.push(s.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let s=t.points[e];this.points.push(new F().fromArray(s))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};$c=class extends En{constructor(t=new Nt,e=new Nt,i=new Nt,s=new Nt){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=i,this.v3=s}getPoint(t,e=new Nt){let i=e,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return i.set(Cr(t,s.x,r.x,o.x,a.x),Cr(t,s.y,r.y,o.y,a.y)),i}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Gc=class extends En{constructor(t=new F,e=new F,i=new F,s=new F){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=i,this.v3=s}getPoint(t,e=new F){let i=e,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return i.set(Cr(t,s.x,r.x,o.x,a.x),Cr(t,s.y,r.y,o.y,a.y),Cr(t,s.z,r.z,o.z,a.z)),i}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Wc=class extends En{constructor(t=new Nt,e=new Nt){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new Nt){let i=e;return t===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(t).add(this.v1)),i}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new Nt){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Xc=class extends En{constructor(t=new F,e=new F){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new F){let i=e;return t===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(t).add(this.v1)),i}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new F){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},qc=class extends En{constructor(t=new Nt,e=new Nt,i=new Nt){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=i}getPoint(t,e=new Nt){let i=e,s=this.v0,r=this.v1,o=this.v2;return i.set(Ar(t,s.x,r.x,o.x),Ar(t,s.y,r.y,o.y)),i}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},na=class extends En{constructor(t=new F,e=new F,i=new F){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=i}getPoint(t,e=new F){let i=e,s=this.v0,r=this.v1,o=this.v2;return i.set(Ar(t,s.x,r.x,o.x),Ar(t,s.y,r.y,o.y),Ar(t,s.z,r.z,o.z)),i}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Yc=class extends En{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new Nt){let i=e,s=this.points,r=(s.length-1)*t,o=Math.floor(r),a=r-o,l=s[o===0?o:o-1],h=s[o],c=s[o>s.length-2?s.length-1:o+1],u=s[o>s.length-3?s.length-1:o+2];return i.set(Vu(a,l.x,h.x,c.x,u.x),Vu(a,l.y,h.y,c.y,u.y)),i}copy(t){super.copy(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let s=t.points[e];this.points.push(s.clone())}return this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,i=this.points.length;e<i;e++){let s=this.points[e];t.points.push(s.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let s=t.points[e];this.points.push(new Nt().fromArray(s))}return this}},by=Object.freeze({__proto__:null,ArcCurve:Vc,CatmullRomCurve3:Ws,CubicBezierCurve:$c,CubicBezierCurve3:Gc,EllipseCurve:ea,LineCurve:Wc,LineCurve3:Xc,QuadraticBezierCurve:qc,QuadraticBezierCurve3:na,SplineCurve:Yc}),Po=new F,Io=new F,Fl=new F,Lo=new xi,Dr=class extends $e{constructor(t=null,e=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:t,thresholdAngle:e},t!==null){let s=Math.pow(10,4),r=Math.cos(Ds*e),o=t.getIndex(),a=t.getAttribute("position"),l=o?o.count:a.count,h=[0,0,0],c=["a","b","c"],u=new Array(3),p={},d=[];for(let g=0;g<l;g+=3){o?(h[0]=o.getX(g),h[1]=o.getX(g+1),h[2]=o.getX(g+2)):(h[0]=g,h[1]=g+1,h[2]=g+2);let{a:x,b:m,c:f}=Lo;if(x.fromBufferAttribute(a,h[0]),m.fromBufferAttribute(a,h[1]),f.fromBufferAttribute(a,h[2]),Lo.getNormal(Fl),u[0]=`${Math.round(x.x*s)},${Math.round(x.y*s)},${Math.round(x.z*s)}`,u[1]=`${Math.round(m.x*s)},${Math.round(m.y*s)},${Math.round(m.z*s)}`,u[2]=`${Math.round(f.x*s)},${Math.round(f.y*s)},${Math.round(f.z*s)}`,!(u[0]===u[1]||u[1]===u[2]||u[2]===u[0]))for(let w=0;w<3;w++){let b=(w+1)%3,M=u[w],O=u[b],E=Lo[c[w]],R=Lo[c[b]],I=`${M}_${O}`,v=`${O}_${M}`;v in p&&p[v]?(Fl.dot(p[v].normal)<=r&&(d.push(E.x,E.y,E.z),d.push(R.x,R.y,R.z)),p[v]=null):I in p||(p[I]={index0:h[w],index1:h[b],normal:Fl.clone()})}}for(let g in p)if(p[g]){let{index0:x,index1:m}=p[g];Po.fromBufferAttribute(a,x),Io.fromBufferAttribute(a,m),d.push(Po.x,Po.y,Po.z),d.push(Io.x,Io.y,Io.z)}this.setAttribute("position",new ye(d,3))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}},wi=class n extends $e{constructor(t=1,e=32,i=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:i,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},e=Math.max(3,Math.floor(e)),i=Math.max(2,Math.floor(i));let l=Math.min(o+a,Math.PI),h=0,c=[],u=new F,p=new F,d=[],g=[],x=[],m=[];for(let f=0;f<=i;f++){let w=[],b=f/i,M=0;f===0&&o===0?M=.5/e:f===i&&l===Math.PI&&(M=-.5/e);for(let O=0;O<=e;O++){let E=O/e;u.x=-t*Math.cos(s+E*r)*Math.sin(o+b*a),u.y=t*Math.cos(o+b*a),u.z=t*Math.sin(s+E*r)*Math.sin(o+b*a),g.push(u.x,u.y,u.z),p.copy(u).normalize(),x.push(p.x,p.y,p.z),m.push(E+M,1-b),w.push(h++)}c.push(w)}for(let f=0;f<i;f++)for(let w=0;w<e;w++){let b=c[f][w+1],M=c[f][w],O=c[f+1][w],E=c[f+1][w+1];(f!==0||o>0)&&d.push(b,M,E),(f!==i-1||l<Math.PI)&&d.push(M,O,E)}this.setIndex(d),this.setAttribute("position",new ye(g,3)),this.setAttribute("normal",new ye(x,3)),this.setAttribute("uv",new ye(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},ia=class n extends $e{constructor(t=1,e=.4,i=12,s=48,r=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:i,tubularSegments:s,arc:r},i=Math.floor(i),s=Math.floor(s);let o=[],a=[],l=[],h=[],c=new F,u=new F,p=new F;for(let d=0;d<=i;d++)for(let g=0;g<=s;g++){let x=g/s*r,m=d/i*Math.PI*2;u.x=(t+e*Math.cos(m))*Math.cos(x),u.y=(t+e*Math.cos(m))*Math.sin(x),u.z=e*Math.sin(m),a.push(u.x,u.y,u.z),c.x=t*Math.cos(x),c.y=t*Math.sin(x),p.subVectors(u,c).normalize(),l.push(p.x,p.y,p.z),h.push(g/s),h.push(d/i)}for(let d=1;d<=i;d++)for(let g=1;g<=s;g++){let x=(s+1)*d+g-1,m=(s+1)*(d-1)+g-1,f=(s+1)*(d-1)+g,w=(s+1)*d+g;o.push(x,m,w),o.push(m,f,w)}this.setIndex(o),this.setAttribute("position",new ye(a,3)),this.setAttribute("normal",new ye(l,3)),this.setAttribute("uv",new ye(h,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc)}},sa=class n extends $e{constructor(t=new na(new F(-1,-1,0),new F(-1,1,0),new F(1,1,0)),e=64,i=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:t,tubularSegments:e,radius:i,radialSegments:s,closed:r};let o=t.computeFrenetFrames(e,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new F,l=new F,h=new Nt,c=new F,u=[],p=[],d=[],g=[];x(),this.setIndex(g),this.setAttribute("position",new ye(u,3)),this.setAttribute("normal",new ye(p,3)),this.setAttribute("uv",new ye(d,2));function x(){for(let b=0;b<e;b++)m(b);m(r===!1?e:0),w(),f()}function m(b){c=t.getPointAt(b/e,c);let M=o.normals[b],O=o.binormals[b];for(let E=0;E<=s;E++){let R=E/s*Math.PI*2,I=Math.sin(R),v=-Math.cos(R);l.x=v*M.x+I*O.x,l.y=v*M.y+I*O.y,l.z=v*M.z+I*O.z,l.normalize(),p.push(l.x,l.y,l.z),a.x=c.x+i*l.x,a.y=c.y+i*l.y,a.z=c.z+i*l.z,u.push(a.x,a.y,a.z)}}function f(){for(let b=1;b<=e;b++)for(let M=1;M<=s;M++){let O=(s+1)*(b-1)+(M-1),E=(s+1)*b+(M-1),R=(s+1)*b+M,I=(s+1)*(b-1)+M;g.push(O,E,I),g.push(E,R,I)}}function w(){for(let b=0;b<=e;b++)for(let M=0;M<=s;M++)h.x=b/e,h.y=M/s,d.push(h.x,h.y)}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON();return t.path=this.parameters.path.toJSON(),t}static fromJSON(t){return new n(new by[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}},Qn=class extends bi{static get type(){return"MeshStandardMaterial"}constructor(t){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.color=new Xt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Xt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=ap,this.normalScale=new Nt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Dn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};Xs=class{constructor(t,e,i,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,s=e[i],r=e[i-1];n:{t:{let o;e:{i:if(!(t<s)){for(let a=i+2;;){if(s===void 0){if(t<r)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===a)break;if(r=s,s=e[++i],t<s)break t}o=e.length;break e}if(!(t>=r)){let a=e[1];t<a&&(i=2,r=a);for(let l=i-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(s=r,r=e[--i-1],t>=r)break t}o=i,i=0;break e}break n}for(;i<o;){let a=i+o>>>1;t<e[a]?o=a:i=a+1}if(s=e[i],r=e[i-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,r,s)}return this.interpolate_(i,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,s=this.valueSize,r=t*s;for(let o=0;o!==s;++o)e[o]=i[r+o];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},Zc=class extends Xs{constructor(t,e,i,s){super(t,e,i,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Hd,endingEnd:Hd}}intervalChanged_(t,e,i){let s=this.parameterPositions,r=t-2,o=t+1,a=s[r],l=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case Vd:r=t,a=2*e-i;break;case $d:r=s.length-2,a=e+s[r]-s[r+1];break;default:r=t,a=i}if(l===void 0)switch(this.getSettings_().endingEnd){case Vd:o=t,l=2*i-e;break;case $d:o=1,l=i+s[1]-s[0];break;default:o=t-1,l=e}let h=(i-e)*.5,c=this.valueSize;this._weightPrev=h/(e-a),this._weightNext=h/(l-i),this._offsetPrev=r*c,this._offsetNext=o*c}interpolate_(t,e,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,c=this._offsetPrev,u=this._offsetNext,p=this._weightPrev,d=this._weightNext,g=(i-e)/(s-e),x=g*g,m=x*g,f=-p*m+2*p*x-p*g,w=(1+p)*m+(-1.5-2*p)*x+(-.5+p)*g+1,b=(-1-d)*m+(1.5+d)*x+.5*g,M=d*m-d*x;for(let O=0;O!==a;++O)r[O]=f*o[c+O]+w*o[h+O]+b*o[l+O]+M*o[u+O];return r}},jc=class extends Xs{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t,e,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,c=(i-e)/(s-e),u=1-c;for(let p=0;p!==a;++p)r[p]=o[h+p]*u+o[l+p]*c;return r}},Kc=class extends Xs{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t){return this.copySampleValue_(t-1)}},Tn=class{constructor(t,e,i,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Do(e,this.TimeBufferType),this.values=Do(i,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:Do(t.times,Array),values:Do(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(i.interpolation=s)}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new Kc(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new jc(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Zc(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case Bo:e=this.InterpolantFactoryMethodDiscrete;break;case Ec:e=this.InterpolantFactoryMethodLinear;break;case al:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return console.warn("THREE.KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Bo;case this.InterpolantFactoryMethodLinear:return Ec;case this.InterpolantFactoryMethodSmooth:return al}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,s=e.length;i!==s;++i)e[i]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,s=e.length;i!==s;++i)e[i]*=t}return this}trim(t,e){let i=this.times,s=i.length,r=0,o=s-1;for(;r!==s&&i[r]<t;)++r;for(;o!==-1&&i[o]>e;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=i.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,s=this.values,r=i.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){let l=i[a];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(o!==null&&o>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,l,o),t=!1;break}o=l}if(s!==void 0&&My(s))for(let a=0,l=s.length;a!==l;++a){let h=s[a];if(isNaN(h)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,h),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),s=this.getInterpolation()===al,r=t.length-1,o=1;for(let a=1;a<r;++a){let l=!1,h=t[a],c=t[a+1];if(h!==c&&(a!==1||h!==t[0]))if(s)l=!0;else{let u=a*i,p=u-i,d=u+i;for(let g=0;g!==i;++g){let x=e[u+g];if(x!==e[p+g]||x!==e[d+g]){l=!0;break}}}if(l){if(a!==o){t[o]=t[a];let u=a*i,p=o*i;for(let d=0;d!==i;++d)e[p+d]=e[u+d]}++o}}if(r>0){t[o]=t[r];for(let a=r*i,l=o*i,h=0;h!==i;++h)e[l+h]=e[a+h];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,s=new i(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};Tn.prototype.TimeBufferType=Float32Array;Tn.prototype.ValueBufferType=Float32Array;Tn.prototype.DefaultInterpolation=Ec;ji=class extends Tn{constructor(t,e,i){super(t,e,i)}};ji.prototype.ValueTypeName="bool";ji.prototype.ValueBufferType=Array;ji.prototype.DefaultInterpolation=Bo;ji.prototype.InterpolantFactoryMethodLinear=void 0;ji.prototype.InterpolantFactoryMethodSmooth=void 0;Jc=class extends Tn{};Jc.prototype.ValueTypeName="color";Qc=class extends Tn{};Qc.prototype.ValueTypeName="number";th=class extends Xs{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t,e,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(i-e)/(s-e),h=t*a;for(let c=h+a;h!==c;h+=4)wn.slerpFlat(r,0,o,h-a,o,h,l);return r}},ra=class extends Tn{InterpolantFactoryMethodLinear(t){return new th(this.times,this.values,this.getValueSize(),t)}};ra.prototype.ValueTypeName="quaternion";ra.prototype.InterpolantFactoryMethodSmooth=void 0;Ki=class extends Tn{constructor(t,e,i){super(t,e,i)}};Ki.prototype.ValueTypeName="string";Ki.prototype.ValueBufferType=Array;Ki.prototype.DefaultInterpolation=Bo;Ki.prototype.InterpolantFactoryMethodLinear=void 0;Ki.prototype.InterpolantFactoryMethodSmooth=void 0;eh=class extends Tn{};eh.prototype.ValueTypeName="vector";nh=class{constructor(t,e,i){let s=this,r=!1,o=0,a=0,l,h=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this.itemStart=function(c){a++,r===!1&&s.onStart!==void 0&&s.onStart(c,o,a),r=!0},this.itemEnd=function(c){o++,s.onProgress!==void 0&&s.onProgress(c,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(c){s.onError!==void 0&&s.onError(c)},this.resolveURL=function(c){return l?l(c):c},this.setURLModifier=function(c){return l=c,this},this.addHandler=function(c,u){return h.push(c,u),this},this.removeHandler=function(c){let u=h.indexOf(c);return u!==-1&&h.splice(u,2),this},this.getHandler=function(c){for(let u=0,p=h.length;u<p;u+=2){let d=h[u],g=h[u+1];if(d.global&&(d.lastIndex=0),d.test(c))return g}return null}}},wy=new nh,ih=class{constructor(t){this.manager=t!==void 0?t:wy,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let i=this;return new Promise(function(s,r){i.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}};ih.DEFAULT_MATERIAL_NAME="__DEFAULT";oa=class extends Le{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Xt(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}},Bl=new ne,$u=new F,Gu=new F,sh=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Nt(512,512),this.map=null,this.mapPass=null,this.matrix=new ne,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Zi,this._frameExtents=new Nt(1,1),this._viewportCount=1,this._viewports=[new pe(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera,i=this.matrix;$u.setFromMatrixPosition(t.matrixWorld),e.position.copy($u),Gu.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Gu),e.updateMatrixWorld(),Bl.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Bl),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(Bl)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}},rh=class extends sh{constructor(){super(new Yo(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},aa=class extends oa{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Le.DEFAULT_UP),this.updateMatrix(),this.target=new Le,this.shadow=new rh}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}},la=class extends oa{constructor(t,e){super(t,e),this.isAmbientLight=!0,this.type="AmbientLight"}},xh="\\[\\]\\.:\\/",Sy=new RegExp("["+xh+"]","g"),_h="[^"+xh+"]",Ey="[^"+xh.replace("\\.","")+"]",Ty=/((?:WC+[\/:])*)/.source.replace("WC",_h),Ay=/(WCOD+)?/.source.replace("WCOD",Ey),Cy=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",_h),Ry=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",_h),Py=new RegExp("^"+Ty+Ay+Cy+Ry+"$"),Iy=["material","materials","bones","map"],oh=class{constructor(t,e,i){let s=i||ge.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,s=this._bindings[i];s!==void 0&&s.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=i.length;s!==r;++s)i[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},ge=class n{constructor(t,e,i){this.path=e,this.parsedPath=i||n.parseTrackName(e),this.node=n.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new n.Composite(t,e,i):new n(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Sy,"")}static parseTrackName(t){let e=Py.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=i.nodeName&&i.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=i.nodeName.substring(s+1);Iy.indexOf(r)!==-1&&(i.nodeName=i.nodeName.substring(0,s),i.objectName=r)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===e||a.uuid===e)return a;let l=i(a.children);if(l)return l}return null},s=i(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)t[e++]=i[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=n.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let h=e.objectIndex;switch(i){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let c=0;c<t.length;c++)if(t[c].name===h){h=c;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(h!==void 0){if(t[h]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[h]}}let o=t[s];if(o===void 0){let h=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+h+"."+s+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.needsUpdate!==void 0?a=this.Versioning.NeedsUpdate:t.matrixWorldNeedsUpdate!==void 0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ge.Composite=oh;ge.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ge.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ge.prototype.GetterByBindingType=[ge.prototype._getValue_direct,ge.prototype._getValue_array,ge.prototype._getValue_arrayElement,ge.prototype._getValue_toArray];ge.prototype.SetterByBindingTypeAndVersioning=[[ge.prototype._setValue_direct,ge.prototype._setValue_direct_setNeedsUpdate,ge.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ge.prototype._setValue_array,ge.prototype._setValue_array_setNeedsUpdate,ge.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ge.prototype._setValue_arrayElement,ge.prototype._setValue_arrayElement_setNeedsUpdate,ge.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ge.prototype._setValue_fromArray,ge.prototype._setValue_fromArray_setNeedsUpdate,ge.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];Vb=new Float32Array(1),Wu=new ne,ca=class{constructor(t,e,i=0,s=1/0){this.ray=new Yi(t,e),this.near=i,this.far=s,this.camera=null,this.layers=new Ir,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,e){this.ray.set(t,e)}setFromCamera(t,e){e.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(e).sub(this.ray.origin).normalize(),this.camera=e):e.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,(e.near+e.far)/(e.near-e.far)).unproject(e),this.ray.direction.set(0,0,-1).transformDirection(e.matrixWorld),this.camera=e):console.error("THREE.Raycaster: Unsupported camera type: "+e.type)}setFromXRController(t){return Wu.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Wu),this}intersectObject(t,e=!0,i=[]){return ah(t,this,i,e),i.sort(Xu),i}intersectObjects(t,e=!0,i=[]){for(let s=0,r=t.length;s<r;s++)ah(t[s],this,i,e);return i.sort(Xu),i}};Nr=class{constructor(t=1,e=0,i=0){return this.radius=t,this.phi=e,this.theta=i,this}set(t,e,i){return this.radius=t,this.phi=e,this.theta=i,this}copy(t){return this.radius=t.radius,this.phi=t.phi,this.theta=t.theta,this}makeSafe(){return this.phi=Math.max(1e-6,Math.min(Math.PI-1e-6,this.phi)),this}setFromVector3(t){return this.setFromCartesianCoords(t.x,t.y,t.z)}setFromCartesianCoords(t,e,i){return this.radius=Math.sqrt(t*t+e*e+i*i),this.radius===0?(this.theta=0,this.phi=0):(this.theta=Math.atan2(t,i),this.phi=Math.acos(Ie(e/this.radius,-1,1))),this}clone(){return new this.constructor().copy(this)}},qu=new Nt,Ur=class{constructor(t=new Nt(1/0,1/0),e=new Nt(-1/0,-1/0)){this.isBox2=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=qu.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=1/0,this.max.x=this.max.y=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y}getCenter(t){return this.isEmpty()?t.set(0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,qu).distanceTo(t)}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}},kr=class extends Gs{constructor(t,e=16776960){let i=new Uint16Array([0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7]),s=[1,1,1,-1,1,1,-1,-1,1,1,-1,1,1,1,-1,-1,1,-1,-1,-1,-1,1,-1,-1],r=new $e;r.setIndex(new Qe(i,1)),r.setAttribute("position",new ye(s,3)),super(r,new Mi({color:e,toneMapped:!1})),this.box=t,this.type="Box3Helper",this.geometry.computeBoundingSphere()}updateMatrixWorld(t){let e=this.box;e.isEmpty()||(e.getCenter(this.position),e.getSize(this.scale),this.scale.multiplyScalar(.5),super.updateMatrixWorld(t))}dispose(){this.geometry.dispose(),this.material.dispose()}},ha=class extends Kn{constructor(t,e=null){super(),this.object=t,this.domElement=e,this.enabled=!0,this.state=-1,this.keys={},this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null},this.touches={ONE:null,TWO:null}}connect(){}disconnect(){}dispose(){}update(){}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"170"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="170")});var vh,Fr,Si,Br,zr,fa,Hr=ke(()=>{js();vh=class{constructor(){this.id=0,this.object=null,this.z=0,this.renderOrder=0}},Fr=class{constructor(){this.id=0,this.v1=new Si,this.v2=new Si,this.v3=new Si,this.normalModel=new F,this.vertexNormalsModel=[new F,new F,new F],this.vertexNormalsLength=0,this.color=new Xt,this.material=null,this.uvs=[new Nt,new Nt,new Nt],this.z=0,this.renderOrder=0}},Si=class{constructor(){this.position=new F,this.positionWorld=new F,this.positionScreen=new pe,this.visible=!0}copy(t){this.positionWorld.copy(t.positionWorld),this.positionScreen.copy(t.positionScreen)}},Br=class{constructor(){this.id=0,this.v1=new Si,this.v2=new Si,this.vertexColors=[new Xt,new Xt],this.material=null,this.z=0,this.renderOrder=0}},zr=class{constructor(){this.id=0,this.object=null,this.x=0,this.y=0,this.z=0,this.rotation=0,this.scale=new Nt,this.material=null,this.renderOrder=0}},fa=class{constructor(){let t,e,i=0,s,r,o=0,a,l,h=0,c,u,p=0,d,g,x=0,m,f={objects:[],lights:[],elements:[]},w=new F,b=new pe,M=new Ve(new F(-1,-1,-1),new F(1,1,1)),O=new Ve,E=new Array(3),R=new ne,I=new ne,v=new ne,_=new Zi,P=[],U=[],C=[],V=[],$=[];function z(){let rt=[],pt=[],ot=[],xt=null,ct=new Zt;function Tt(k){xt=k,ct.getNormalMatrix(xt.matrixWorld),rt.length=0,pt.length=0,ot.length=0}function L(k){let j=k.position,Q=k.positionWorld,J=k.positionScreen;Q.copy(j).applyMatrix4(m),J.copy(Q).applyMatrix4(I);let Rt=1/J.w;J.x*=Rt,J.y*=Rt,J.z*=Rt,k.visible=J.x>=-1&&J.x<=1&&J.y>=-1&&J.y<=1&&J.z>=-1&&J.z<=1}function At(k,j,Q){s=Ot(),s.position.set(k,j,Q),L(s)}function vt(k,j,Q){rt.push(k,j,Q)}function Ut(k,j,Q){pt.push(k,j,Q)}function ft(k,j){ot.push(k,j)}function Pt(k,j,Q){return k.visible===!0||j.visible===!0||Q.visible===!0?!0:(E[0]=k.positionScreen,E[1]=j.positionScreen,E[2]=Q.positionScreen,M.intersectsBox(O.setFromPoints(E)))}function ht(k,j,Q){return(Q.positionScreen.x-k.positionScreen.x)*(j.positionScreen.y-k.positionScreen.y)-(Q.positionScreen.y-k.positionScreen.y)*(j.positionScreen.x-k.positionScreen.x)<0}function A(k,j){let Q=U[k],J=U[j];Q.positionScreen.copy(Q.position).applyMatrix4(v),J.positionScreen.copy(J.position).applyMatrix4(v),gt(Q.positionScreen,J.positionScreen)===!0&&(Q.positionScreen.multiplyScalar(1/Q.positionScreen.w),J.positionScreen.multiplyScalar(1/J.positionScreen.w),c=Z(),c.id=xt.id,c.v1.copy(Q),c.v2.copy(J),c.z=Math.max(Q.positionScreen.z,J.positionScreen.z),c.renderOrder=xt.renderOrder,c.material=xt.material,xt.material.vertexColors&&(c.vertexColors[0].fromArray(pt,k*3),c.vertexColors[1].fromArray(pt,j*3)),f.elements.push(c))}function y(k,j,Q,J){let Rt=U[k],Mt=U[j],Ct=U[Q];if(Pt(Rt,Mt,Ct)!==!1&&(J.side===yn||ht(Rt,Mt,Ct)===!0)){a=Wt(),a.id=xt.id,a.v1.copy(Rt),a.v2.copy(Mt),a.v3.copy(Ct),a.z=(Rt.positionScreen.z+Mt.positionScreen.z+Ct.positionScreen.z)/3,a.renderOrder=xt.renderOrder,w.subVectors(Ct.position,Mt.position),b.subVectors(Rt.position,Mt.position),w.cross(b),a.normalModel.copy(w),a.normalModel.applyMatrix3(ct).normalize();for(let qt=0;qt<3;qt++){let dt=a.vertexNormalsModel[qt];dt.fromArray(rt,arguments[qt]*3),dt.applyMatrix3(ct).normalize(),a.uvs[qt].fromArray(ot,arguments[qt]*2)}a.vertexNormalsLength=3,a.material=J,J.vertexColors&&a.color.fromArray(pt,k*3),f.elements.push(a)}}return{setObject:Tt,projectVertex:L,checkTriangleVisibility:Pt,checkBackfaceCulling:ht,pushVertex:At,pushNormal:vt,pushColor:Ut,pushUv:ft,pushLine:A,pushTriangle:y}}let K=new z;function G(rt){if(rt.visible===!1)return;if(rt.isLight)f.lights.push(rt);else if(rt.isMesh||rt.isLine||rt.isPoints){if(rt.material.visible===!1||rt.frustumCulled===!0&&_.intersectsObject(rt)===!1)return;lt(rt)}else if(rt.isSprite){if(rt.material.visible===!1||rt.frustumCulled===!0&&_.intersectsSprite(rt)===!1)return;lt(rt)}let pt=rt.children;for(let ot=0,xt=pt.length;ot<xt;ot++)G(pt[ot])}function lt(rt){t=mt(),t.id=rt.id,t.object=rt,w.setFromMatrixPosition(rt.matrixWorld),w.applyMatrix4(I),t.z=w.z,t.renderOrder=rt.renderOrder,f.objects.push(t)}this.projectScene=function(rt,pt,ot,xt){l=0,u=0,g=0,f.elements.length=0,rt.matrixWorldAutoUpdate===!0&&rt.updateMatrixWorld(),pt.parent===null&&pt.matrixWorldAutoUpdate===!0&&pt.updateMatrixWorld(),R.copy(pt.matrixWorldInverse),I.multiplyMatrices(pt.projectionMatrix,R),_.setFromProjectionMatrix(I),e=0,f.objects.length=0,f.lights.length=0,G(rt),ot===!0&&f.objects.sort(It);let ct=f.objects;for(let Tt=0,L=ct.length;Tt<L;Tt++){let At=ct[Tt].object,vt=At.geometry;if(K.setObject(At),m=At.matrixWorld,r=0,At.isMesh){let Ut=At.material,ft=Array.isArray(Ut),Pt=vt.attributes,ht=vt.groups;if(Pt.position===void 0)continue;let A=Pt.position.array;for(let y=0,k=A.length;y<k;y+=3){let j=A[y],Q=A[y+1],J=A[y+2],Rt=vt.morphAttributes.position;if(Rt!==void 0){let Mt=vt.morphTargetsRelative,Ct=At.morphTargetInfluences;for(let qt=0,dt=Rt.length;qt<dt;qt++){let _t=Ct[qt];if(_t===0)continue;let Bt=Rt[qt];Mt?(j+=Bt.getX(y/3)*_t,Q+=Bt.getY(y/3)*_t,J+=Bt.getZ(y/3)*_t):(j+=(Bt.getX(y/3)-A[y])*_t,Q+=(Bt.getY(y/3)-A[y+1])*_t,J+=(Bt.getZ(y/3)-A[y+2])*_t)}}K.pushVertex(j,Q,J)}if(Pt.normal!==void 0){let y=Pt.normal.array;for(let k=0,j=y.length;k<j;k+=3)K.pushNormal(y[k],y[k+1],y[k+2])}if(Pt.color!==void 0){let y=Pt.color.array;for(let k=0,j=y.length;k<j;k+=3)K.pushColor(y[k],y[k+1],y[k+2])}if(Pt.uv!==void 0){let y=Pt.uv.array;for(let k=0,j=y.length;k<j;k+=2)K.pushUv(y[k],y[k+1])}if(vt.index!==null){let y=vt.index.array;if(ht.length>0)for(let k=0;k<ht.length;k++){let j=ht[k];if(Ut=ft===!0?At.material[j.materialIndex]:At.material,Ut!==void 0)for(let Q=j.start,J=j.start+j.count;Q<J;Q+=3)K.pushTriangle(y[Q],y[Q+1],y[Q+2],Ut)}else for(let k=0,j=y.length;k<j;k+=3)K.pushTriangle(y[k],y[k+1],y[k+2],Ut)}else if(ht.length>0)for(let y=0;y<ht.length;y++){let k=ht[y];if(Ut=ft===!0?At.material[k.materialIndex]:At.material,Ut!==void 0)for(let j=k.start,Q=k.start+k.count;j<Q;j+=3)K.pushTriangle(j,j+1,j+2,Ut)}else for(let y=0,k=A.length/3;y<k;y+=3)K.pushTriangle(y,y+1,y+2,Ut)}else if(At.isLine){v.multiplyMatrices(I,m);let Ut=vt.attributes;if(Ut.position!==void 0){let ft=Ut.position.array;for(let Pt=0,ht=ft.length;Pt<ht;Pt+=3)K.pushVertex(ft[Pt],ft[Pt+1],ft[Pt+2]);if(Ut.color!==void 0){let Pt=Ut.color.array;for(let ht=0,A=Pt.length;ht<A;ht+=3)K.pushColor(Pt[ht],Pt[ht+1],Pt[ht+2])}if(vt.index!==null){let Pt=vt.index.array;for(let ht=0,A=Pt.length;ht<A;ht+=2)K.pushLine(Pt[ht],Pt[ht+1])}else{let Pt=At.isLineSegments?2:1;for(let ht=0,A=ft.length/3-1;ht<A;ht+=Pt)K.pushLine(ht,ht+1)}}}else if(At.isPoints){v.multiplyMatrices(I,m);let Ut=vt.attributes;if(Ut.position!==void 0){let ft=Ut.position.array;for(let Pt=0,ht=ft.length;Pt<ht;Pt+=3)b.set(ft[Pt],ft[Pt+1],ft[Pt+2],1),b.applyMatrix4(v),nt(b,At,pt)}}else At.isSprite&&(At.modelViewMatrix.multiplyMatrices(pt.matrixWorldInverse,At.matrixWorld),b.set(m.elements[12],m.elements[13],m.elements[14],1),b.applyMatrix4(I),nt(b,At,pt))}return xt===!0&&f.elements.sort(It),f};function nt(rt,pt,ot){let xt=1/rt.w;rt.z*=xt,rt.z>=-1&&rt.z<=1&&(d=ut(),d.id=pt.id,d.x=rt.x*xt,d.y=rt.y*xt,d.z=rt.z,d.renderOrder=pt.renderOrder,d.object=pt,d.rotation=pt.rotation,d.scale.x=pt.scale.x*Math.abs(d.x-(rt.x+ot.projectionMatrix.elements[0])/(rt.w+ot.projectionMatrix.elements[12])),d.scale.y=pt.scale.y*Math.abs(d.y-(rt.y+ot.projectionMatrix.elements[5])/(rt.w+ot.projectionMatrix.elements[13])),d.material=pt.material,f.elements.push(d))}function mt(){if(e===i){let rt=new vh;return P.push(rt),i++,e++,rt}return P[e++]}function Ot(){if(r===o){let rt=new Si;return U.push(rt),o++,r++,rt}return U[r++]}function Wt(){if(l===h){let rt=new Fr;return C.push(rt),h++,l++,rt}return C[l++]}function Z(){if(u===p){let rt=new Br;return V.push(rt),p++,u++,rt}return V[u++]}function ut(){if(g===x){let rt=new zr;return $.push(rt),x++,g++,rt}return $[g++]}function It(rt,pt){return rt.renderOrder!==pt.renderOrder?rt.renderOrder-pt.renderOrder:rt.z!==pt.z?pt.z-rt.z:rt.id!==pt.id?rt.id-pt.id:0}function gt(rt,pt){let ot=0,xt=1,ct=rt.z+rt.w,Tt=pt.z+pt.w,L=-rt.z+rt.w,At=-pt.z+pt.w;return ct>=0&&Tt>=0&&L>=0&&At>=0?!0:ct<0&&Tt<0||L<0&&At<0?!1:(ct<0?ot=Math.max(ot,ct/(ct-Tt)):Tt<0&&(xt=Math.min(xt,ct/(ct-Tt))),L<0?ot=Math.max(ot,L/(L-At)):At<0&&(xt=Math.min(xt,L/(L-At))),xt<ot?!1:(rt.lerp(pt,ot),pt.lerp(rt,1-xt),!0))}}}});var ma,_p=ke(()=>{js();Hr();Hr();Hr();Hr();ma=class{constructor(){let t,e,i,s,r,o,a,l,h,c,u,p=0,d=null,g=1,x,m,f=this,w=new Ur,b=new Ur,M=new Xt,O=new Xt,E=new Xt,R=new Xt,I=new Xt,v=new Xt,_=new F,P=new F,U=new F,C=new Zt,V=new ne,$=new ne,z=[],K=new fa,G=document.createElementNS("http://www.w3.org/2000/svg","svg");this.domElement=G,this.autoClear=!0,this.sortObjects=!0,this.sortElements=!0,this.overdraw=.5,this.outputColorSpace=We,this.info={render:{vertices:0,faces:0}},this.setQuality=function(ot){switch(ot){case"high":g=1;break;case"low":g=0;break}},this.setClearColor=function(ot){v.set(ot)},this.setPixelRatio=function(){},this.setSize=function(ot,xt){s=ot,r=xt,o=s/2,a=r/2,G.setAttribute("viewBox",-o+" "+-a+" "+s+" "+r),G.setAttribute("width",s),G.setAttribute("height",r),w.min.set(-o,-a),w.max.set(o,a)},this.getSize=function(){return{width:s,height:r}},this.setPrecision=function(ot){d=ot};function lt(){for(p=0;G.childNodes.length>0;)G.removeChild(G.childNodes[0])}function nt(ot){return d!==null?ot.toFixed(d):ot}this.clear=function(){lt(),G.style.backgroundColor=v.getStyle(f.outputColorSpace)},this.render=function(ot,xt){if(!(xt instanceof $s)){console.error("THREE.SVGRenderer.render: camera is not an instance of Camera.");return}let ct=ot.background;ct&&ct.isColor?(lt(),G.style.backgroundColor=ct.getStyle(f.outputColorSpace)):this.autoClear===!0&&this.clear(),f.info.render.vertices=0,f.info.render.faces=0,V.copy(xt.matrixWorldInverse),$.multiplyMatrices(xt.projectionMatrix,V),t=K.projectScene(ot,xt,this.sortObjects,this.sortElements),e=t.elements,i=t.lights,C.getNormalMatrix(xt.matrixWorldInverse),mt(i),x="",m="";for(let Tt=0,L=e.length;Tt<L;Tt++){let At=e[Tt],vt=At.material;if(!(vt===void 0||vt.opacity===0)){if(b.makeEmpty(),At instanceof zr)l=At,l.x*=o,l.y*=-a,Wt(l,At,vt);else if(At instanceof Br)l=At.v1,h=At.v2,l.positionScreen.x*=o,l.positionScreen.y*=-a,h.positionScreen.x*=o,h.positionScreen.y*=-a,b.setFromPoints([l.positionScreen,h.positionScreen]),w.intersectsBox(b)===!0&&Z(l,h,vt);else if(At instanceof Fr){if(l=At.v1,h=At.v2,c=At.v3,l.positionScreen.z<-1||l.positionScreen.z>1||h.positionScreen.z<-1||h.positionScreen.z>1||c.positionScreen.z<-1||c.positionScreen.z>1)continue;l.positionScreen.x*=o,l.positionScreen.y*=-a,h.positionScreen.x*=o,h.positionScreen.y*=-a,c.positionScreen.x*=o,c.positionScreen.y*=-a,this.overdraw>0&&(It(l.positionScreen,h.positionScreen,this.overdraw),It(h.positionScreen,c.positionScreen,this.overdraw),It(c.positionScreen,l.positionScreen,this.overdraw)),b.setFromPoints([l.positionScreen,h.positionScreen,c.positionScreen]),w.intersectsBox(b)===!0&&ut(l,h,c,At,vt)}}}rt(),ot.traverseVisible(function(Tt){if(Tt.isSVGObject){if(_.setFromMatrixPosition(Tt.matrixWorld),_.applyMatrix4($),_.z<-1||_.z>1)return;let L=_.x*o,At=-_.y*a,vt=Tt.node;vt.setAttribute("transform","translate("+L+","+At+")"),G.appendChild(vt)}})};function mt(ot){E.setRGB(0,0,0),R.setRGB(0,0,0),I.setRGB(0,0,0);for(let xt=0,ct=ot.length;xt<ct;xt++){let Tt=ot[xt],L=Tt.color;Tt.isAmbientLight?(E.r+=L.r,E.g+=L.g,E.b+=L.b):Tt.isDirectionalLight?(R.r+=L.r,R.g+=L.g,R.b+=L.b):Tt.isPointLight&&(I.r+=L.r,I.g+=L.g,I.b+=L.b)}}function Ot(ot,xt,ct,Tt){for(let L=0,At=ot.length;L<At;L++){let vt=ot[L],Ut=vt.color;if(vt.isDirectionalLight){let ft=_.setFromMatrixPosition(vt.matrixWorld).normalize(),Pt=ct.dot(ft);if(Pt<=0)continue;Pt*=vt.intensity,Tt.r+=Ut.r*Pt,Tt.g+=Ut.g*Pt,Tt.b+=Ut.b*Pt}else if(vt.isPointLight){let ft=_.setFromMatrixPosition(vt.matrixWorld),Pt=ct.dot(_.subVectors(ft,xt).normalize());if(Pt<=0||(Pt*=vt.distance==0?1:1-Math.min(xt.distanceTo(ft)/vt.distance,1),Pt==0))continue;Pt*=vt.intensity,Tt.r+=Ut.r*Pt,Tt.g+=Ut.g*Pt,Tt.b+=Ut.b*Pt}}}function Wt(ot,xt,ct){let Tt=xt.scale.x*o,L=xt.scale.y*a;ct.isPointsMaterial&&(Tt*=ct.size,L*=ct.size);let At="M"+nt(ot.x-Tt*.5)+","+nt(ot.y-L*.5)+"h"+nt(Tt)+"v"+nt(L)+"h"+nt(-Tt)+"z",vt="";(ct.isSpriteMaterial||ct.isPointsMaterial)&&(vt="fill:"+ct.color.getStyle(f.outputColorSpace)+";fill-opacity:"+ct.opacity),gt(vt,At)}function Z(ot,xt,ct){let Tt="M"+nt(ot.positionScreen.x)+","+nt(ot.positionScreen.y)+"L"+nt(xt.positionScreen.x)+","+nt(xt.positionScreen.y);if(ct.isLineBasicMaterial){let L="fill:none;stroke:"+ct.color.getStyle(f.outputColorSpace)+";stroke-opacity:"+ct.opacity+";stroke-width:"+ct.linewidth+";stroke-linecap:"+ct.linecap;ct.isLineDashedMaterial&&(L=L+";stroke-dasharray:"+ct.dashSize+","+ct.gapSize),gt(L,Tt)}}function ut(ot,xt,ct,Tt,L){f.info.render.vertices+=3,f.info.render.faces++;let At="M"+nt(ot.positionScreen.x)+","+nt(ot.positionScreen.y)+"L"+nt(xt.positionScreen.x)+","+nt(xt.positionScreen.y)+"L"+nt(ct.positionScreen.x)+","+nt(ct.positionScreen.y)+"z",vt="";L.isMeshBasicMaterial?(M.copy(L.color),L.vertexColors&&M.multiply(Tt.color)):L.isMeshLambertMaterial||L.isMeshPhongMaterial||L.isMeshStandardMaterial?(O.copy(L.color),L.vertexColors&&O.multiply(Tt.color),M.copy(E),P.copy(ot.positionWorld).add(xt.positionWorld).add(ct.positionWorld).divideScalar(3),Ot(i,P,Tt.normalModel,M),M.multiply(O).add(L.emissive)):L.isMeshNormalMaterial&&(U.copy(Tt.normalModel).applyMatrix3(C).normalize(),M.setRGB(U.x,U.y,U.z).multiplyScalar(.5).addScalar(.5)),L.wireframe?vt="fill:none;stroke:"+M.getStyle(f.outputColorSpace)+";stroke-opacity:"+L.opacity+";stroke-width:"+L.wireframeLinewidth+";stroke-linecap:"+L.wireframeLinecap+";stroke-linejoin:"+L.wireframeLinejoin:vt="fill:"+M.getStyle(f.outputColorSpace)+";fill-opacity:"+L.opacity,gt(vt,At)}function It(ot,xt,ct){let Tt=xt.x-ot.x,L=xt.y-ot.y,At=Tt*Tt+L*L;if(At===0)return;let vt=ct/Math.sqrt(At);Tt*=vt,L*=vt,xt.x+=Tt,xt.y+=L,ot.x-=Tt,ot.y-=L}function gt(ot,xt){m===ot?x+=xt:(rt(),m=ot,x=xt)}function rt(){x&&(u=pt(p++),u.setAttribute("d",x),u.setAttribute("style",m),G.appendChild(u)),x="",m=""}function pt(ot){return z[ot]==null&&(z[ot]=document.createElementNS("http://www.w3.org/2000/svg","path"),g==0&&z[ot].setAttribute("shape-rendering","crispEdges")),z[ot]}}}});function Ny(n){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(n.pointerId),this.domElement.addEventListener("pointermove",this._onPointerMove),this.domElement.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(n)&&(this._addPointer(n),n.pointerType==="touch"?this._onTouchStart(n):this._onMouseDown(n)))}function Uy(n){this.enabled!==!1&&(n.pointerType==="touch"?this._onTouchMove(n):this._onMouseMove(n))}function ky(n){switch(this._removePointer(n),this._pointers.length){case 0:this.domElement.releasePointerCapture(n.pointerId),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(bp),this.state=le.NONE;break;case 1:let t=this._pointers[0],e=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:e.x,pageY:e.y});break}}function Oy(n){let t;switch(n.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case Ji.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(n),this.state=le.DOLLY;break;case Ji.ROTATE:if(n.ctrlKey||n.metaKey||n.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(n),this.state=le.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(n),this.state=le.ROTATE}break;case Ji.PAN:if(n.ctrlKey||n.metaKey||n.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(n),this.state=le.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(n),this.state=le.PAN}break;default:this.state=le.NONE}this.state!==le.NONE&&this.dispatchEvent(bh)}function Fy(n){switch(this.state){case le.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(n);break;case le.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(n);break;case le.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(n);break}}function By(n){this.enabled===!1||this.enableZoom===!1||this.state!==le.NONE||(n.preventDefault(),this.dispatchEvent(bh),this._handleMouseWheel(this._customWheelEvent(n)),this.dispatchEvent(bp))}function zy(n){this.enabled===!1||this.enablePan===!1||this._handleKeyDown(n)}function Hy(n){switch(this._trackPointer(n),this._pointers.length){case 1:switch(this.touches.ONE){case Qi.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(n),this.state=le.TOUCH_ROTATE;break;case Qi.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(n),this.state=le.TOUCH_PAN;break;default:this.state=le.NONE}break;case 2:switch(this.touches.TWO){case Qi.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(n),this.state=le.TOUCH_DOLLY_PAN;break;case Qi.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(n),this.state=le.TOUCH_DOLLY_ROTATE;break;default:this.state=le.NONE}break;default:this.state=le.NONE}this.state!==le.NONE&&this.dispatchEvent(bh)}function Vy(n){switch(this._trackPointer(n),this.state){case le.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(n),this.update();break;case le.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(n),this.update();break;case le.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(n),this.update();break;case le.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(n),this.update();break;default:this.state=le.NONE}}function $y(n){this.enabled!==!1&&n.preventDefault()}function Gy(n){n.key==="Control"&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function Wy(n){n.key==="Control"&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}var vp,bh,bp,ga,yp,Dy,Te,qe,le,yh,xa,Mp=ke(()=>{js();vp={type:"change"},bh={type:"start"},bp={type:"end"},ga=new Yi,yp=new vn,Dy=Math.cos(70*cp.DEG2RAD),Te=new F,qe=2*Math.PI,le={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},yh=1e-6,xa=class extends ha{constructor(t,e=null){super(t,e),this.state=le.NONE,this.enabled=!0,this.target=new F,this.cursor=new F,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:Ji.ROTATE,MIDDLE:Ji.DOLLY,RIGHT:Ji.PAN},this.touches={ONE:Qi.ROTATE,TWO:Qi.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._domElementKeyEvents=null,this._lastPosition=new F,this._lastQuaternion=new wn,this._lastTargetPosition=new F,this._quat=new wn().setFromUnitVectors(t.up,new F(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new Nr,this._sphericalDelta=new Nr,this._scale=1,this._panOffset=new F,this._rotateStart=new Nt,this._rotateEnd=new Nt,this._rotateDelta=new Nt,this._panStart=new Nt,this._panEnd=new Nt,this._panDelta=new Nt,this._dollyStart=new Nt,this._dollyEnd=new Nt,this._dollyDelta=new Nt,this._dollyDirection=new F,this._mouse=new Nt,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=Uy.bind(this),this._onPointerDown=Ny.bind(this),this._onPointerUp=ky.bind(this),this._onContextMenu=$y.bind(this),this._onMouseWheel=By.bind(this),this._onKeyDown=zy.bind(this),this._onTouchStart=Hy.bind(this),this._onTouchMove=Vy.bind(this),this._onMouseDown=Oy.bind(this),this._onMouseMove=Fy.bind(this),this._interceptControlDown=Gy.bind(this),this._interceptControlUp=Wy.bind(this),this.domElement!==null&&this.connect(),this.update()}connect(){this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(t){t.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=t}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(vp),this.update(),this.state=le.NONE}update(t=null){let e=this.object.position;Te.copy(e).sub(this.target),Te.applyQuaternion(this._quat),this._spherical.setFromVector3(Te),this.autoRotate&&this.state===le.NONE&&this._rotateLeft(this._getAutoRotationAngle(t)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let i=this.minAzimuthAngle,s=this.maxAzimuthAngle;isFinite(i)&&isFinite(s)&&(i<-Math.PI?i+=qe:i>Math.PI&&(i-=qe),s<-Math.PI?s+=qe:s>Math.PI&&(s-=qe),i<=s?this._spherical.theta=Math.max(i,Math.min(s,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(i+s)/2?Math.max(i,this._spherical.theta):Math.min(s,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let r=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let o=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),r=o!=this._spherical.radius}if(Te.setFromSpherical(this._spherical),Te.applyQuaternion(this._quatInverse),e.copy(this.target).add(Te),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let o=null;if(this.object.isPerspectiveCamera){let a=Te.length();o=this._clampDistance(a*this._scale);let l=a-o;this.object.position.addScaledVector(this._dollyDirection,l),this.object.updateMatrixWorld(),r=!!l}else if(this.object.isOrthographicCamera){let a=new F(this._mouse.x,this._mouse.y,0);a.unproject(this.object);let l=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),r=l!==this.object.zoom;let h=new F(this._mouse.x,this._mouse.y,0);h.unproject(this.object),this.object.position.sub(h).add(a),this.object.updateMatrixWorld(),o=Te.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;o!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(o).add(this.object.position):(ga.origin.copy(this.object.position),ga.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(ga.direction))<Dy?this.object.lookAt(this.target):(yp.setFromNormalAndCoplanarPoint(this.object.up,this.target),ga.intersectPlane(yp,this.target))))}else if(this.object.isOrthographicCamera){let o=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),o!==this.object.zoom&&(this.object.updateProjectionMatrix(),r=!0)}return this._scale=1,this._performCursorZoom=!1,r||this._lastPosition.distanceToSquared(this.object.position)>yh||8*(1-this._lastQuaternion.dot(this.object.quaternion))>yh||this._lastTargetPosition.distanceToSquared(this.target)>yh?(this.dispatchEvent(vp),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(t){return t!==null?qe/60*this.autoRotateSpeed*t:qe/60/60*this.autoRotateSpeed}_getZoomScale(t){let e=Math.abs(t*.01);return Math.pow(.95,this.zoomSpeed*e)}_rotateLeft(t){this._sphericalDelta.theta-=t}_rotateUp(t){this._sphericalDelta.phi-=t}_panLeft(t,e){Te.setFromMatrixColumn(e,0),Te.multiplyScalar(-t),this._panOffset.add(Te)}_panUp(t,e){this.screenSpacePanning===!0?Te.setFromMatrixColumn(e,1):(Te.setFromMatrixColumn(e,0),Te.crossVectors(this.object.up,Te)),Te.multiplyScalar(t),this._panOffset.add(Te)}_pan(t,e){let i=this.domElement;if(this.object.isPerspectiveCamera){let s=this.object.position;Te.copy(s).sub(this.target);let r=Te.length();r*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*t*r/i.clientHeight,this.object.matrix),this._panUp(2*e*r/i.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(t*(this.object.right-this.object.left)/this.object.zoom/i.clientWidth,this.object.matrix),this._panUp(e*(this.object.top-this.object.bottom)/this.object.zoom/i.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(t,e){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let i=this.domElement.getBoundingClientRect(),s=t-i.left,r=e-i.top,o=i.width,a=i.height;this._mouse.x=s/o*2-1,this._mouse.y=-(r/a)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(t){return Math.max(this.minDistance,Math.min(this.maxDistance,t))}_handleMouseDownRotate(t){this._rotateStart.set(t.clientX,t.clientY)}_handleMouseDownDolly(t){this._updateZoomParameters(t.clientX,t.clientX),this._dollyStart.set(t.clientX,t.clientY)}_handleMouseDownPan(t){this._panStart.set(t.clientX,t.clientY)}_handleMouseMoveRotate(t){this._rotateEnd.set(t.clientX,t.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let e=this.domElement;this._rotateLeft(qe*this._rotateDelta.x/e.clientHeight),this._rotateUp(qe*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(t){this._dollyEnd.set(t.clientX,t.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(t){this._panEnd.set(t.clientX,t.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(t){this._updateZoomParameters(t.clientX,t.clientY),t.deltaY<0?this._dollyIn(this._getZoomScale(t.deltaY)):t.deltaY>0&&this._dollyOut(this._getZoomScale(t.deltaY)),this.update()}_handleKeyDown(t){let e=!1;switch(t.code){case this.keys.UP:t.ctrlKey||t.metaKey||t.shiftKey?this._rotateUp(qe*this.rotateSpeed/this.domElement.clientHeight):this._pan(0,this.keyPanSpeed),e=!0;break;case this.keys.BOTTOM:t.ctrlKey||t.metaKey||t.shiftKey?this._rotateUp(-qe*this.rotateSpeed/this.domElement.clientHeight):this._pan(0,-this.keyPanSpeed),e=!0;break;case this.keys.LEFT:t.ctrlKey||t.metaKey||t.shiftKey?this._rotateLeft(qe*this.rotateSpeed/this.domElement.clientHeight):this._pan(this.keyPanSpeed,0),e=!0;break;case this.keys.RIGHT:t.ctrlKey||t.metaKey||t.shiftKey?this._rotateLeft(-qe*this.rotateSpeed/this.domElement.clientHeight):this._pan(-this.keyPanSpeed,0),e=!0;break}e&&(t.preventDefault(),this.update())}_handleTouchStartRotate(t){if(this._pointers.length===1)this._rotateStart.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),i=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._rotateStart.set(i,s)}}_handleTouchStartPan(t){if(this._pointers.length===1)this._panStart.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),i=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._panStart.set(i,s)}}_handleTouchStartDolly(t){let e=this._getSecondPointerPosition(t),i=t.pageX-e.x,s=t.pageY-e.y,r=Math.sqrt(i*i+s*s);this._dollyStart.set(0,r)}_handleTouchStartDollyPan(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enablePan&&this._handleTouchStartPan(t)}_handleTouchStartDollyRotate(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enableRotate&&this._handleTouchStartRotate(t)}_handleTouchMoveRotate(t){if(this._pointers.length==1)this._rotateEnd.set(t.pageX,t.pageY);else{let i=this._getSecondPointerPosition(t),s=.5*(t.pageX+i.x),r=.5*(t.pageY+i.y);this._rotateEnd.set(s,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let e=this.domElement;this._rotateLeft(qe*this._rotateDelta.x/e.clientHeight),this._rotateUp(qe*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(t){if(this._pointers.length===1)this._panEnd.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),i=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._panEnd.set(i,s)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(t){let e=this._getSecondPointerPosition(t),i=t.pageX-e.x,s=t.pageY-e.y,r=Math.sqrt(i*i+s*s);this._dollyEnd.set(0,r),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let o=(t.pageX+e.x)*.5,a=(t.pageY+e.y)*.5;this._updateZoomParameters(o,a)}_handleTouchMoveDollyPan(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enablePan&&this._handleTouchMovePan(t)}_handleTouchMoveDollyRotate(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enableRotate&&this._handleTouchMoveRotate(t)}_addPointer(t){this._pointers.push(t.pointerId)}_removePointer(t){delete this._pointerPositions[t.pointerId];for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId){this._pointers.splice(e,1);return}}_isTrackingPointer(t){for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId)return!0;return!1}_trackPointer(t){let e=this._pointerPositions[t.pointerId];e===void 0&&(e=new Nt,this._pointerPositions[t.pointerId]=e),e.set(t.pageX,t.pageY)}_getSecondPointerPosition(t){let e=t.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[e]}_customWheelEvent(t){let e=t.deltaMode,i={clientX:t.clientX,clientY:t.clientY,deltaY:t.deltaY};switch(e){case 1:i.deltaY*=16;break;case 2:i.deltaY*=100;break}return t.ctrlKey&&!this._controlActive&&(i.deltaY*=10),i}}});var _a,Ks,wp,Sp,Ep,Tp,va,Ap=ke(()=>{js();_a=class extends Le{constructor(t=document.createElement("div")){super(),this.isCSS2DObject=!0,this.element=t,this.element.style.position="absolute",this.element.style.userSelect="none",this.element.setAttribute("draggable",!1),this.center=new Nt(.5,.5),this.addEventListener("removed",function(){this.traverse(function(e){e.element instanceof e.element.ownerDocument.defaultView.Element&&e.element.parentNode!==null&&e.element.remove()})})}copy(t,e){return super.copy(t,e),this.element=t.element.cloneNode(!0),this.center=t.center,this}},Ks=new F,wp=new ne,Sp=new ne,Ep=new F,Tp=new F,va=class{constructor(t={}){let e=this,i,s,r,o,a={objects:new WeakMap},l=t.element!==void 0?t.element:document.createElement("div");l.style.overflow="hidden",this.domElement=l,this.getSize=function(){return{width:i,height:s}},this.render=function(g,x){g.matrixWorldAutoUpdate===!0&&g.updateMatrixWorld(),x.parent===null&&x.matrixWorldAutoUpdate===!0&&x.updateMatrixWorld(),wp.copy(x.matrixWorldInverse),Sp.multiplyMatrices(x.projectionMatrix,wp),c(g,g,x),d(g)},this.setSize=function(g,x){i=g,s=x,r=i/2,o=s/2,l.style.width=g+"px",l.style.height=x+"px"};function h(g){g.isCSS2DObject&&(g.element.style.display="none");for(let x=0,m=g.children.length;x<m;x++)h(g.children[x])}function c(g,x,m){if(g.visible===!1){h(g);return}if(g.isCSS2DObject){Ks.setFromMatrixPosition(g.matrixWorld),Ks.applyMatrix4(Sp);let f=Ks.z>=-1&&Ks.z<=1&&g.layers.test(m.layers)===!0,w=g.element;w.style.display=f===!0?"":"none",f===!0&&(g.onBeforeRender(e,x,m),w.style.transform="translate("+-100*g.center.x+"%,"+-100*g.center.y+"%)translate("+(Ks.x*r+r)+"px,"+(-Ks.y*o+o)+"px)",w.parentNode!==l&&l.appendChild(w),g.onAfterRender(e,x,m));let b={distanceToCameraSquared:u(m,g)};a.objects.set(g,b)}for(let f=0,w=g.children.length;f<w;f++)c(g.children[f],x,m)}function u(g,x){return Ep.setFromMatrixPosition(g.matrixWorld),Tp.setFromMatrixPosition(x.matrixWorld),Ep.distanceToSquared(Tp)}function p(g){let x=[];return g.traverseVisible(function(m){m.isCSS2DObject&&x.push(m)}),x}function d(g){let x=p(g).sort(function(f,w){if(f.renderOrder!==w.renderOrder)return w.renderOrder-f.renderOrder;let b=a.objects.get(f).distanceToCameraSquared,M=a.objects.get(w).distanceToCameraSquared;return b-M}),m=x.length;for(let f=0,w=x.length;f<w;f++)x[f].element.style.zIndex=m-f}}}});var Lp={};qr(Lp,{mount:()=>Jy});function Pp(n){return n?n.tier>=3||n.hw.includes("gpu")&&["b.forward","b.sampler"].includes(n.comp)?null:($r[Ip(n.comp)]??$r["p.client"]).clone().add(Et(0,2.5,0)):$r["p.client"].clone().add(Et(0,2.5,0))}function Jy(n){let t=new Jo;t.background=new Xt("#0f1115");let e=new He(42,1,.5,2e3),i=document.createElement("canvas"),s=i.getContext("webgl2",{antialias:!0}),r=s?new Ko({canvas:i,context:s,antialias:!0}):new ma;s||(r.setQuality("high"),r.setPrecision(2)),r.domElement.setAttribute("role","img"),r.domElement.setAttribute("aria-label","3D hardware board. Drag to rotate, scroll to zoom, select a component to inspect it."),r.setPixelRatio(Math.min(2,devicePixelRatio)),r.domElement.dataset.world="stacked",Object.assign(r.domElement.style,{position:"absolute",inset:"0",display:"block"});let o=new va;Object.assign(o.domElement.style,{position:"absolute",inset:"0",pointerEvents:"none",overflow:"hidden"});let a=document.createElement("style");a.textContent=qy,n.append(a,r.domElement,o.domElement);let l=new xa(e,r.domElement);l.enableDamping=!0,t.add(new la(16777215,.6));let h=new aa(16777215,1.3);h.position.set(-40,120,60),t.add(h);let c=new Map,u=[],p=[];function d(B,N,H,it=""){let T=document.createElement("div");T.className=`sw-lbl ${it}`,T.textContent=B;let Y=new _a(T);Y.position.copy(N),t.add(Y);let W={o:Y,el:T,show:H};return p.push(W),W}function g(B,N,H,it,T){let Y=c.get(B)??{meshes:[],mats:[],edges:[],glow:T};Y.meshes.push(N),Y.mats.push(H),it&&Y.edges.push(it),c.set(B,Y),N.userData.pick={kind:"hw",id:B},u.push(N)}function x(B,N,H,it=Yy,T=.45){let Y=new Qn({color:it,roughness:.6,metalness:.1});Y.userData.base=new Xt(it);let W=new xe(new cn(H.x,H.y,H.z),Y);W.position.copy(N),t.add(W);let st=new Mi({color:Cp});return W.add(new Gs(new Dr(W.geometry),st)),g(B,W,Y,st,T),W}function m(B,N,H,it){let T=new Qn({color:it,roughness:.5});T.userData.base=new Xt(it);let Y=new xe(new sa(N,s?60:15,H,s?10:4),T);t.add(Y),g(B,Y,T,null,.6)}let f=B=>ya.get(B)?.name??B,w=B=>B<=2,b=B=>B>=3,M=new xe(new cn(150,1,95),new Qn({color:"#161a21"}));M.position.set(0,-.6,2),t.add(M),x("cpu",Et(-25,1,-22),Et(14,2,14),"#2b3342",.25),d(f("cpu"),Et(-25,2.5,-13),w,"big");for(let B=0;B<8;B++)x(`core${B}`,Et(-29.5+B%4*3,2.4,-25+Math.floor(B/4)*5),Et(2.4,.8,4),"#323c4d");for(let B=0;B<4;B++)x("ram",Et(-10+B*2.6,1.5,-22),Et(1.4,3,22));d(f("ram"),Et(-1,3,-22),w,"big").o.center.set(0,.5),x("nic",Et(-52,1,8),Et(9,2,7)),d(f("nic"),Et(-52,2.5,13.5),w),x("nvme",Et(-28,.6,20),Et(16,1.2,4.5)),d(f("nvme"),Et(-28,1.5,24.5),w),x("gpu",Et(35,1,15),Et(62,2,36),"#1d222b",.05),d(f("gpu"),Et(22,2.5,35.5),w,"big");let O=[];for(let B=0;B<36;B++)O.push(x(`sm${B}`,Et(10+B%6*4,2.6,4+Math.floor(B/6)*4.2),Et(3.2,1.2,3.4)));d("36 SMs",Et(20,4,-1.5),b,"big"),x("l2",Et(40,2.4,15),Et(5,.8,26)),d(f("l2"),Et(40,3.5,30),b);for(let B=0;B<4;B++)x("vram",Et(56,2.6,4+B*7.5),Et(7,1.2,6)),x(`mc${B}`,Et(48.5,2.3,4+B*7.5),Et(3,.6,4));d("GDDR7 16 GiB (VRAM)",Et(56,4.5,33.5),()=>!0,"big"),d("4 memory controllers",Et(48.5,3.5,-1.5),b),x("ce0",Et(8,2.3,30),Et(3,.6,3)),x("ce1",Et(12,2.3,30),Et(3,.6,3)),d("copy engines",Et(10,3.5,33),B=>B===3);let E=new Ws([Et(-18,1,-15),Et(-14,.6,-6),Et(-6,.6,12),Et(-2,.6,30),Et(3,1.4,30),Et(6.5,2.3,30)]);m("pcie",E,.9,"#3a4757"),d(f("pcie"),Et(-8,2.5,8),w,"big"),m("dmi",new Ws([Et(-26,1,-15),Et(-27,.8,4),Et(-28,.8,18)]),.5,"#3a3f4a"),d(f("dmi"),Et(-31,2,11),B=>B>=1&&B<=2);let R=d("",Et(0,6,48),B=>B<=1,"stat big"),I=d("",Et(30,4.5,-7),b,"stat"),v=new Yn;t.add(v);for(let B=0;B<4;B++){let N=new xe(new cn(1.3,.35,1.4),new Qn({color:"#46536a"}));N.position.set(-.75+B%2*1.5,.8,-.8+Math.floor(B/2)*1.6),v.add(N)}let _=new xe(new cn(3,.2,.25),new Qn({color:"#6a5a3a"}));_.position.set(0,.75,1.6),v.add(_);let P=d("4 sub-partitions (warp schedulers, register files) \xB7 L1 / shared memory. Per-warp detail: Nsight Compute",Et(0,0,0),B=>B===5,"stat"),U={};for(let[B,N]of Object.entries($r)){let H="#6b7385",it=new Qn({color:H,transparent:!0,opacity:.35,emissive:0}),T=new xe(new cn(B==="p.bridge"?9:13,.5,5),it);T.position.copy(N),t.add(T),T.userData.pick={kind:"proc",id:B},u.push(T);let Y=c.get(jy[B]).meshes[0].position,W=new Mi({color:H,transparent:!0,opacity:.5});t.add(new Lr(new $e().setFromPoints([N.clone().add(Et(0,-.25,0)),Et(N.x,Y.y+1,N.z)]),W));let st=d(`${f(B).split(/ \(|:/)[0]} [${Ky[B]}]`,N.clone().add(B==="p.bridge"?Et(0,.3,-2.6):Et(-7,.3,0)),()=>!0,"proc");st.o.center.set(B==="p.bridge"?.5:1,B==="p.bridge"?1:.5),st.el.style.setProperty("--pc",H),st.el.title=f(B),U[B]={mat:it,L:st}}let C=new Gs(new Dr(new cn(62.6,2.2,36.6)),new Mi({color:"#6b7385",transparent:!0,opacity:.45}));C.position.set(35,1,15),t.add(C);let V=new Sn({color:"#ffffff"}),$=new xe(new wi(.9,s?24:5,s?16:3),V);t.add($),$.userData.pick={kind:"exec"},u.push($);let z=new xe(new wi(1.8,s?24:5,s?16:3),new Sn({color:"#ffffff",transparent:!0,opacity:.2}));$.add(z);let K=Array.from({length:14},()=>{let B=new xe(new wi(.5,s?10:5,s?8:3),new Sn({color:"#ffffff",transparent:!0,opacity:0}));return t.add(B),B}),G=d("",Et(0,0,0),()=>!0,"pulse");$.add(G.o),G.o.position.set(0,3.2,0);let lt=Array.from({length:60},(B,N)=>{let H=new xe(new wi(.35,s?8:5,s?6:3),new Sn({color:"#ffffff",transparent:!0,opacity:0}));return H.userData.pick={kind:"kernel"},t.add(H),u.push(H),{m:H,u:N/60,lane:N%4}}),nt=new xe(new wi(1.2,s?16:5,s?12:3),new Sn({color:"#ffffff"}));nt.userData.pick={kind:"transfer"},t.add(nt),u.push(nt);let mt=new Yn;t.add(mt);let Ot=new kr(new Ve,16777215);Ot.visible=!1,t.add(Ot);let Wt=new kr(new Ve,new Xt(_e.hardware));Wt.visible=!1,t.add(Wt);let Z=B=>{let N=new Ve;return c.get(B).meshes.forEach(H=>N.expandByObject(H)),N},ut=[$r["p.worker"].clone().add(Et(0,2.5,0)),Et(-20,3,-16),...E.getPoints(10)],It=[],gt=null;function rt(B,N){let H=B.kernel;if(!H||N&&N.tier===5&&N.id!==H.id)return Rp.clone();let it=Et(0,0,0);for(let T=0;T<H.gpu.sms;T++)it.add(O[T].position);return it.divideScalar(H.gpu.sms).add(Et(0,3,0))}function pt(B,N,H){let it=Pp(N),T=it?"host":"gpu",Y=it??rt(B,N);H?($.position.copy(Y),It=[]):gt&&T!==gt?It=(T==="gpu"?ut:[...ut].reverse()).map(W=>W.clone()).concat([Y]):It=[Y],gt=T}function ot(B,N,H){let it=e.aspect||1,T=N/Math.tan(e.fov*Math.PI/360)/Math.min(1,it);return{target:B,pos:B.clone().add(H.clone().normalize().multiplyScalar(T))}}function xt(B){let N=B.tiers.hardware,H=c.has(B.sel)?B.sel:null,it=H&&/^sm\d+$/.test(H)?H:"sm0";if(N===5)return ot(c.get(it).meshes[0].position.clone(),5.5,Et(.25,1,.75));if(H&&ya.get(H).tier===N){let T=Z(H),Y=T.getSize(Et(0,0,0));return ot(T.getCenter(Et(0,0,0)),Math.max(14,Math.max(Y.x,Y.z)*.7),Et(0,1,.6))}return[ot(Et(-4,4,0),92,Et(0,1.3,1)),ot(Et(-4,2,0),84,Et(0,1.4,.9)),ot(Et(-4,2,2),76,Et(0,1,.6)),ot(Et(34,2,15),34,Et(0,1,.55)),ot(Et(33,2.6,15),27,Et(0,1,.45))][N]}let ct=null,Tt=null;function L(B,N){if(!(Tt&&Tt.target.distanceTo(B.target)<.01&&Tt.pos.distanceTo(B.pos)<.01)){if(Tt=B,N){l.target.copy(B.target),e.position.copy(B.pos),ct=null;return}ct={from:{target:l.target.clone(),pos:e.position.clone()},to:B,t0:performance.now(),dur:900}}}let At=null,vt=null,Ut=!0;function ft(B,N){let H=c.get(B);H&&(H.mats.forEach(it=>it.emissive.copy(N).multiplyScalar(H.glow)),H.edges.forEach(it=>it.color.copy(N)))}function Pt(B){let N=Re();At=N;let H=B.tiers.hardware,it=B.tiers.execution,T=N.exec[it];vt=T;let Y=new Xt(Vr[N.flow]??_e.execution);for(let at of c.values())at.mats.forEach(Dt=>{Dt.color.copy(Dt.userData.base),Dt.emissive.setRGB(0,0,0)}),at.edges.forEach(Dt=>Dt.color.set(Cp));for(let at of T?.hw??[])at!=="vram"&&at!=="l2"&&ft(at,Y);for(let at of N.transfers)for(let Dt of[at.from,at.to,"pcie","ce0"])ft(Dt,Y);let W=N.kernel;if(O.forEach((at,Dt)=>{W&&Dt<W.gpu.sms?(at.material.color.copy(Y),at.material.emissive.copy(Y).multiplyScalar(.35)):Dt<N.sample.smActive&&at.material.color.copy(Zy)}),W){let at=Math.max(.25,N.sample.dram);for(let Dt of["vram","l2","mc0","mc1","mc2","mc3"])ft(Dt,Y),c.get(Dt).mats.forEach(Kt=>Kt.emissive.multiplyScalar(at))}for(let[at,Dt]of Object.entries(U)){let Kt=N.phases.find(Ft=>Ip(Ft.comp)===at),wt=!!Kt;Dt.mat.opacity=wt?.9:.3,Dt.mat.color.set(wt?Vr[Kt.flow]:"#6b7385"),Dt.mat.emissive.set(wt?Vr[Kt.flow]:"#000000").multiplyScalar(.4),Dt.L.el.classList.toggle("on",wt),Dt.L.el.style.setProperty("--pc",wt?Vr[Kt.flow]:"#6b7385")}V.color.copy(Y),z.material.color.copy(Y),K.forEach(at=>at.material.color.copy(Y)),lt.forEach(at=>at.m.material.color.copy(Y)),nt.material.color.copy(Y),G.el.style.setProperty("--pc",`#${Y.getHexString()}`),G.el.textContent=Xy(T),G.el.classList.toggle("sel",!!T&&B.sel===T.id);for(let at of p)at.o.visible=!!at.show(H);R.el.textContent=`GPU ${Math.round(N.sample.gpuUtil*100)}% \xB7 VRAM ${N.sample.vramGiB} / 16 GiB \xB7 CPU ${Math.round(N.sample.cpu*100)}% (100 \xB5s sample)`,I.el.textContent=W?`${W.name}: ${W.gpu.sms}/36 SMs \xB7 ${W.gpu.dramMB} MB from VRAM${W.gpu.profiled?" (profiled)":" (inferred, not profiled)"}`:`no kernel running \xB7 ${N.sample.smActive}/36 SMs active in this 100 \xB5s sample`;let st=c.get(c.has(B.sel)&&/^sm\d+$/.test(B.sel)?B.sel:"sm0").meshes[0].position;v.visible=H===5,v.position.copy(st),P.o.position.copy(st).add(Et(0,2.4,-2.6)),mt.children.forEach(at=>{at.geometry.dispose(),at.material.dispose()}),mt.clear();let yt=new Map;for(let at of ri()){let Dt=ya.get(at),Kt=Pp(Dt)??Rp.clone(),wt=Kt.toArray().join();yt.has(wt)||yt.set(wt,{pos:Kt,units:[]}),yt.get(wt).units.push(Dt)}for(let{pos:at,units:Dt}of yt.values()){let Kt=Vr[Dt[0].flow]??_e.execution;Dt.forEach((wt,Ft)=>{let Jt=new xe(new ia(1.6,.25,8,24),new Sn({color:Kt}));Jt.rotation.x=Math.PI/2,Jt.position.copy(at).add(Et(0,.6*Ft,0)),Jt.userData.pick={kind:"unit",id:wt.id},mt.add(Jt)})}Wt.visible=c.has(B.sel),Wt.visible&&Wt.box.copy(Z(B.sel)).expandByScalar(.4),pt(N,T,Ut),L(xt(B),Ut),Ut=!1}let ht=new ca,A=new Nt;function y(B){let N=r.domElement.getBoundingClientRect();A.set((B.clientX-N.left)/N.width*2-1,-((B.clientY-N.top)/N.height)*2+1),ht.setFromCamera(A,e);let H=ht.intersectObjects([...u,...mt.children],!0);for(let it of H){if(!it.object.visible||it.object.material?.opacity===0)continue;let T=it.object;for(;T&&!T.userData.pick;)T=T.parent;if(!T)continue;let Y=T.userData.pick;if(!(Y.kind==="transfer"&&!At?.transfers.length)&&!(Y.kind==="kernel"&&!At?.kernel))return{...Y,obj:T}}return null}function k(B){let N=y(B);r.domElement.style.cursor=N?"pointer":"",Ot.visible=!!N,N&&Ot.box.copy(N.kind==="hw"?Z(N.id):new Ve().setFromObject(N.obj)).expandByScalar(.25)}let j=null,Q=B=>{j={x:B.clientX,y:B.clientY}};function J(B){if(!j||Math.hypot(B.clientX-j.x,B.clientY-j.y)>5)return;j=null;let N=y(B);N&&(N.kind==="hw"?(fe(N.id),Ce("hardware",ya.get(N.id).tier)):N.kind==="proc"?fe(N.id):N.kind==="exec"&&vt?fe(vt.id):N.kind==="kernel"?fe(At.kernel.id):N.kind==="transfer"?fe(At.transfers[0].id):N.kind==="unit"&&fe(N.id))}let Rt=r.domElement;Rt.addEventListener("pointermove",k),Rt.addEventListener("pointerdown",Q),Rt.addEventListener("pointerup",J),Rt.addEventListener("pointerleave",()=>{Ot.visible=!1});function Mt(){let B=n.clientWidth,N=n.clientHeight;!B||!N||(r.setSize(B,N),o.setSize(B,N),e.aspect=B/N,e.updateProjectionMatrix(),Tt=null,Ut||L(xt(D),!1))}let Ct=new ResizeObserver(Mt);Ct.observe(n),Mt();let qt=B=>B<.5?4*B*B*B:1-Math.pow(-2*B+2,3)/2,dt=performance.now(),_t=0;function Bt(B){if(!s&&B-dt<65){_t=requestAnimationFrame(Bt);return}let N=Math.max(0,Math.min(.05,(B-dt)/1e3));if(dt=B,ct){let T=qt(Math.min(1,(B-ct.t0)/ct.dur));l.target.lerpVectors(ct.from.target,ct.to.target,T),e.position.lerpVectors(ct.from.pos,ct.to.pos,T),T>=1&&(ct=null)}if(l.update(),It.length){let T=It[0],Y=T.clone().sub($.position),W=70*N;Y.length()<=W?($.position.copy(T),It.shift()):$.position.add(Y.setLength(W))}K.forEach((T,Y)=>{T.position.lerp(Y?K[Y-1].position:$.position,.35),T.material.opacity=.35*(1-Y/K.length)}),z.scale.setScalar(1+.15*Math.sin(B/180)),mt.children.forEach(T=>T.scale.setScalar(1+.12*Math.sin(B/200)));let H=At?.kernel;for(let T of lt){if(T.m.material.opacity=H?.9:0,!H)continue;T.u+=N*(.25+Math.min(1.5,H.gpu.dramMB/20)),T.u>1&&(T.u-=1);let Y=4+T.lane*7.5,W=Et(56,3.4,Y),st=Et(48.5,2.9,Y),yt=Et(40,3.1,Y),at=O[(T.lane*7+Math.floor(T.u*97))%Math.max(1,H.gpu.sms)].position.clone().add(Et(0,.8,0));T.m.position.copy(T.u<.33?W.lerp(st,T.u/.33):T.u<.66?st.lerp(yt,(T.u-.33)/.33):yt.lerp(at,(T.u-.66)/.34))}let it=At?.transfers?.[0];if(nt.visible=!!it,it){let T=B/1600%1;nt.position.copy(E.getPoint(it.from==="ram"?T:1-T))}r.render(t,e),o.render(t,e),_t=requestAnimationFrame(Bt)}let Yt=be(Pt);return _t=requestAnimationFrame(Bt),()=>{cancelAnimationFrame(_t),Yt(),Ct.disconnect(),l.dispose(),Rt.removeEventListener("pointermove",k),Rt.removeEventListener("pointerdown",Q),Rt.removeEventListener("pointerup",J),t.traverse(B=>{B.geometry?.dispose(),[B.material].flat().forEach(N=>N?.dispose())}),r.dispose?.(),r.forceContextLoss?.(),a.remove(),r.domElement.remove(),o.domElement.remove()}}var ya,Ip,Vr,Et,Xy,qy,Yy,Cp,Zy,Rp,$r,jy,Ky,Dp=ke(()=>{js();_p();Mp();Ap();rn();({byId:ya,processOf:Ip,FLOW_COLOR:Vr}=bt),Et=(n,t,e)=>new F(n,t,e),Xy=n=>n?n.name.replace(/ \(.*\)$/,""):"before the first iteration",qy=`
.sw-lbl { font:600 12px ui-monospace, monospace; color:#d7dae0; background:#0f1115d9; border:1px solid #2a2f3a;
  padding:1px 6px; border-radius:4px; white-space:nowrap; pointer-events:none; }
.sw-lbl.big { font-size:13px; }
.sw-lbl.proc { border-left:4px solid var(--pc); color:#aab1bf; }
.sw-lbl.proc.on { color:#fff; background:#1b2230; border-color:var(--pc); }
.sw-lbl.pulse { color:#fff; border-color:var(--pc); background:#11161fee; font-size:13px; }
.sw-lbl.stat { color:${_e.hardware}; }
.sw-lbl.sel { outline:2px solid ${_e.hardware}; }`,Yy="#262c37",Cp="#3a4352",Zy=new Xt("#3a4454"),Rp=Et(20,5,15),$r={"p.client":Et(-25,8,-31),"p.http":Et(-25,8,-24),"p.worker":Et(-25,8,-17),"p.bridge":Et(-52,7,8)},jy={"p.client":"cpu","p.http":"cpu","p.worker":"cpu","p.bridge":"nic"},Ky={"p.client":"client","p.http":"server","p.worker":"server","p.bridge":"network"}});function Np(n,t,e,i){t.style.transformOrigin="0 0";let s=()=>{t.style.transform=`translate(${e.x}px,${e.y}px) scale(${e.k})`,i?.(e)},r=d=>{d.preventDefault();let g=n.getBoundingClientRect(),x=d.clientX-g.left,m=d.clientY-g.top,f=Math.max(.5,Math.min(16,e.k*Math.exp(-d.deltaY*.0015)));e.x=x-(x-e.x)*(f/e.k),e.y=m-(m-e.y)*(f/e.k),e.k=f,s()},o=null,a=!1,l=d=>{d.button===0&&(o={x:d.clientX,y:d.clientY,vx:e.x,vy:e.y,on:!1,id:d.pointerId})},h=d=>{if(!o)return;let g=d.clientX-o.x,x=d.clientY-o.y;!o.on&&Math.hypot(g,x)<4||(o.on||(o.on=!0,n.setPointerCapture(o.id),n.style.cursor="grabbing"),e.x=o.vx+g,e.y=o.vy+x,s())},c=()=>{o?.on&&(a=!0,n.style.cursor=""),o=null},u=d=>{a&&(a=!1,d.stopPropagation(),d.preventDefault())},p=()=>{Object.assign(e,{k:1,x:0,y:0}),s()};return n.addEventListener("wheel",r,{passive:!1}),n.addEventListener("pointerdown",l),n.addEventListener("pointermove",h),n.addEventListener("pointerup",c),n.addEventListener("click",u,!0),n.addEventListener("dblclick",p),s(),{reset:p,dispose(){n.removeEventListener("wheel",r),n.removeEventListener("pointerdown",l),n.removeEventListener("pointermove",h),n.removeEventListener("pointerup",c),n.removeEventListener("click",u,!0),n.removeEventListener("dblclick",p)}}}var Up=ke(()=>{});var Gp={};qr(Gp,{mount:()=>ob});function rb(n){let t=[],e=c=>c===0?"start":c===1?"end":"middle",i=(c,u,p,d="",g=0,x)=>t.push(`<text x="${c}" y="${u}" class="${d}" text-anchor="${e(g)}"${x?` style="fill:${x}"`:""}>${Ai(p)}</text>`);function s(c,u,p,d,g,{lit:x=!1,label:m,cls:f="",op:w,pick:b}={}){let M=b?` class="pk${b[0]===D.sel?" sel":""}" data-hw="${b[0]}" data-tier="${b[1]}"`:"";t.push(`<g${M}><title>${Ai(Fp.get(b?.[0])?.name??m??"")}</title><rect x="${c-p/2}" y="${u-d/2}" width="${p}" height="${d}" rx=".25" fill="${g}"
      fill-opacity="${w??(x?.95:.3)}" ${x?'stroke="#fff" stroke-width=".1"':""}/>`),m&&t.push(`<text x="${c}" y="${u}" class="${f}${x?" dark":""}" text-anchor="middle">${Ai(m)}</text>`),t.push("</g>")}function r([c,u],[p,d],g,x="#9fb0c6",m=.35){t.push(`<line x1="${c}" y1="${u}" x2="${p}" y2="${d}" stroke="${g?x:"#3a475c"}" stroke-width="${g?m*1.8:m}" stroke-opacity="${g?.95:.6}"/>`),g&&t.push(`<line class="flow" x1="${c}" y1="${u}" x2="${p}" y2="${d}" stroke="#fff" stroke-width="${Math.min(1.3,m*3)}"/>`)}let o=(c,u,p,d,g)=>{for(let x=0;x<36;x++)s(c+x%6*2.05,u+Math.floor(x/6)*2.05,1.75,1.75,d,{lit:x<p,op:x<p?.95:.2,pick:[`sm${x}`,g]})},a=`sample avg ${n.sample.smActive} of 36 SMs over ${hn(n.sample.t)} to ${hn(n.sample.t+100)} (100 \xB5s state)`;function l(c,u=0,p=0,d=1){let g=n.hwActive,x=n.transfers[0],m=(b,M)=>[u+b*d,p-M*d],f={cpu:[-11,3,10,5.5,"#8a96a8","CPU i9-9900K"],ram:[-11,-5.5,10,3.2,"#8a96a8","RAM 62 GiB"],gpu:[9,3,12,5.5,tn,"GPU RTX 5060 Ti"],vram:[9,-5.5,12,3.2,"#7aa2ff","VRAM 16 GiB"],nvme:[-1,-8.6,7,2.2,"#58d68d","NVMe SN7100"],nic:[-1,7.6,7,2.2,"#b48ef0","NIC veth/eth0"]};r(m(-6,3.6),m(3,3.6),!!x&&x.from==="ram",tn,.35*d),r(m(3,2.4),m(-6,2.4),!!x&&x.from==="vram",tn,.35*d),r(m(-11,.25),m(-11,-3.9),!!x&&x.from==="ram","#8a96a8",.35*d),r(m(9,.25),m(9,-3.9),g.has("vram")||!!x,"#7aa2ff",.35*d),r(m(-6,1),m(-1,-7.5),!1,void 0,.35*d),r(m(-6,5),m(-1,6.5),g.has("nic"),"#b48ef0",.35*d);let w={cpu:3,ram:2,gpu:3,vram:4,nvme:2,nic:2};for(let[b,[M,O,E,R,I,v]]of Object.entries(f))s(...m(M,O),E*d,R*d,I,{lit:g.has(b),label:d<1?v.split(" ")[0]:v,cls:d<1?"sub":"big",pick:[b,w[b]]});if(d===1&&(i(...m(-1.5,.9),"PCIe gen 3 x8","sub",.5),i(...m(-3.6,-2.4),"DMI","sub",.5),i(-21,-10.2,"MSI MPG Z390M board","sub")),c){let b=Eh.find(M=>M.t0>D.t);i(-21,10.6,x?`in flight: ${x.what}, ${x.bytes} B ${x.from} -> ${x.to}`:`no copy in flight \xB7 next: ${b?`${b.what} at ${hn(b.t0)}`:"none"}`,"big")}}return[()=>{s(-12,.5,18,17,"#2a3446",{op:.55,pick:["sys",1]}),i(-20.4,-7.2,"system: 1 node, 1 GPU","big"),l(!1,-12,1.4,.36),s(-12,7.2,15,1.6,"#2a3446",{op:.9,label:"node: MPG Z390M (click to open)",cls:"sub",pick:["board",1]});let c=n.sample;i(0,-8.4,"sample at the cursor (100 \xB5s state, not a stop)","sub"),[["GPU busy",c.gpuUtil,es(c.gpuUtil)],["SMs active",c.smActive/36,`${c.smActive} of 36 (avg)`],["DRAM bw",c.dram,es(c.dram)],["PCIe",c.pcie,es(c.pcie)],["CPU",c.cpu,es(c.cpu)],["VRAM",c.vramGiB/16,`${c.vramGiB} of 16 GiB`]].forEach(([u,p,d],g)=>{let x=-5.6+g*2.6;i(5.6,x,u,"",1),s(12,x,11,1.4,"#2a3446",{op:.9}),s(6.5+5.5*p,x,Math.max(.05,11*p),1.4,tn,{op:.95}),i(17.8,x,d,"sub")})},()=>l(!1),()=>l(!0),()=>{let[c,u]=ba(n),p=n.kernel?n.kernel.gpu.sms:0;i(-21,-9.6,n.kernel?`kernel grid: ${n.kernel.name} on ${p} of 36 SMs`:`GPU idle at the cursor${c?` \xB7 ${u}: ${c.name}`:""}`,"big"),i(-21,-7.8,a,"sub"),o(-19.5,-5.4,p,tn,4),s(-4.8,.8,2.6,12,"#4fd1e8",{lit:n.hwActive.has("l2"),label:"L2",cls:"big",pick:["l2",4]});for(let d=0;d<4;d++)s(-.6,-3.6+d*2.9,3,2.4,"#4fd1e8",{lit:!!n.kernel,label:`MC${d}`,pick:[`mc${d}`,4]});s(4,.8,3,12,"#7aa2ff",{lit:n.hwActive.has("vram"),label:"VRAM",cls:"big",pick:["vram",4]}),s(-4.8,8.6,2.6,1.8,"#58d68d",{lit:n.hwActive.has("ce0"),label:"CE0",pick:["ce0",2]}),s(-.6,8.6,3,1.8,"#58d68d",{label:"CE1",pick:["ce1",2]}),i(8.6,-5.8,"CPU cores","big");for(let d=0;d<8;d++)s(9.8+d%4*2.6,-3.2+Math.floor(d/4)*2.6,2.2,2.2,"#8a96a8",{op:.3,pick:[`core${d}`,3]});i(8.6,2.2,"per-core use: missing (not collected)","sub")},()=>{let[c,u]=ba(n);if(!c){i(0,-1,"no kernel near the cursor: the GPU is idle","big",.5),i(0,1.6,`the request is in: ${n.exec[2]?.name??"-"}`,"sub",.5);return}i(-21,-9.6,`kernel grid: ${c.name}, ${c.gpu.grid} blocks on ${c.gpu.sms} of 36 SMs (${u})`,"big"),i(-21,-7.8,a,"sub"),o(-19.5,-5.4,c.gpu.sms,Hp[c.gpu.kind],5),s(2,.8,3,12,"#4fd1e8",{lit:!0,label:"L2",cls:"big",pick:["l2",4]}),s(15,.8,4,12,"#7aa2ff",{lit:!0,label:"VRAM",cls:"big",pick:["vram",4]}),r([13,-1],[3.5,-1],!0,"#7aa2ff",.3+Math.min(1.2,c.gpu.dramMB/40)),r([.5,-1],[-7,-1],!0,"#4fd1e8",.3+Math.min(1.2,c.gpu.l2MB/40)),i(8.3,-3.6,`VRAM -> L2: ${c.gpu.dramMB} MB`,"big",.5),i(-3.2,-3.6,`L2 -> SMs: ${c.gpu.l2MB} MB`,"big",.5),i(-21,8.8,`occupancy ${es(c.gpu.occ)} \xB7 ${c.gpu.profiled?"sample profile":"estimated bytes \xB7 sample profile on iteration 2"}`,"sub"),i(-21,10.4,`launched by ${c.launch} at ${hn(c.cpuT)} on the CPU \xB7 click an SM for SM internals`,"sub")},()=>{let[c,u]=ba(n);s(-9,0,22,15,"#2a3446",{op:.55}),i(-19.4,-6.2,`one SM${c?` running ${c.name}`:""}`,"big");for(let p=0;p<4;p++)s(-15.6+p*4.4,-1.8,3.9,4.4,tn,{op:.28,label:`sched ${p}`,cls:"sub"});s(-9,3,20.4,1.8,"#c792ea",{op:.3,label:"register file"}),s(-9,5.4,20.4,1.8,"#4fd1e8",{op:.3,label:"L1 / shared memory"}),t.push(`<rect x="3.4" y="-6" width="18.2" height="12" rx=".3" fill="#101827" stroke="${tn}" stroke-width=".1"/>`),i(4.2,-4.6,"SM internals","big",0,tn),i(4.2,-3,c?`${c.name} (${u})`:"no kernel near the cursor"),["Warps share registers and memory","within a streaming multiprocessor.","The offline replay includes","an example of SM occupancy.","Live counters require Nsight Compute."].forEach((p,d)=>i(4.2,-1.3+d*1.3,p,"sub"))}][D.tiers.hardware](),t.join("")}function ob(n){let t=N=>`d12.spine.top.${N}`,e=document.createElement("div");e.className="sp2",e.innerHTML=`<style>${nb}</style>
    <div class="lens"><div class="lhead">${kp.map(([N,H])=>`<button data-mode="${N}">${H}</button>`).join("")}<span class="ctx"></span><span class="note"></span></div>
      <div class="lbody"></div></div>
    <div class="hdiv" title="drag to resize the lens"></div>
    <div class="spine"><svg></svg><div class="hl"></div><div class="legend">Flow${tb.map(([N,H])=>`<span style="color:${Bp[N]}" title="${H}">${H.split(":")[0]}</span>`).join("")}</div></div>`,n.append(e);let i=e.querySelector(".lens"),s=e.querySelector(".lbody"),r=e.querySelector(".ctx"),o=e.querySelector(".note"),a=e.querySelector(".spine"),l=a.querySelector("svg"),h=a.querySelector(".hl"),c=Ti.get(t("tab"),n.clientWidth<720?"hw":"split");kp.some(([N])=>N===c)||(c="split");let u=+Ti.get(t("frac"),.51),p=+Ti.get(t("split"),.48),d=()=>{i.style.height=`${(u*100).toFixed(1)}%`};d();let g=null,x=null,m="",f=null,w=null,b=[],M=Object.fromEntries(["arch","hw"].map(N=>{try{return[N,JSON.parse(Ti.get(t(`zoom.${N}`),""))]}catch{return[N,{k:1,x:0,y:0}]}}));function O(N,H,it){let T=N.querySelector(".pbody"),Y=document.createElement("span");Y.className="ztag",N.querySelector(".ptitle").append(Y),T.style.overflow="hidden",T.append(it);let W=Np(T,it,M[H],st=>{Y.textContent=st.k===1&&!st.x&&!st.y?"wheel zoom \xB7 drag pan":`\xD7${st.k.toFixed(1)} \xB7 double-click resets`,Ti.set(t(`zoom.${H}`),JSON.stringify(st))});b.push(W)}function E(){g?.(),g=null,x=null,m="",s.replaceChildren(),b.forEach(T=>T.dispose()),b=[],e.querySelectorAll(".lhead button").forEach(T=>T.classList.toggle("on",T.dataset.mode===c));let N=(T,Y)=>{let W=document.createElement("div");return W.className="pane",W.innerHTML=`<div class="ptitle" style="color:${Y}">${T}</div><div class="pbody"></div>`,s.append(W),W},H=null,it=null;if(c!=="hw"&&(H=N("architecture",Vp),H.style.flex="1"),c==="split"){let T=document.createElement("div");T.className="vdiv",T.title="drag to resize",s.append(T),I(T,Y=>{let W=s.getBoundingClientRect();p=Math.max(.15,Math.min(.85,(Y.clientX-W.left)/W.width)),H.style.flex=`0 0 ${p*100}%`},()=>Ti.set(t("split"),p)),H.style.flex=`0 0 ${p*100}%`}if(c!=="arch"&&(it=N("hardware",tn),it.style.flex="1",f=it.querySelector(".ptitle"),x=he("svg",{class:"hwsvg",viewBox:"-22 -11.5 44 23",preserveAspectRatio:"xMidYMid meet"}),O(it,"hw",x),x.addEventListener("click",T=>{let Y=T.target.closest("[data-hw]");Y&&(fe(Y.dataset.hw),Ce("hardware",Number(Y.dataset.tier)))})),w=H,H){let T=document.createElement("div");T.className="zc",O(H,"arch",T);let Y=fs(T,{size:"full"});g=typeof Y=="function"?Y:null}}e.querySelector(".lhead").addEventListener("click",N=>{let H=N.target.closest("button[data-mode]");!H||H.dataset.mode===c||(c=H.dataset.mode,Ti.set(t("tab"),c),E(),R(!0))});function R(N){if(!x)return;let H=Re(),[it]=ba(H),T=[D.tiers.hardware,H.exec.map(Y=>Y?.id).join(),it?.id,H.transfers[0]?.id,Eh.find(Y=>Y.t0>D.t)?.id,D.tiers.hardware===0||D.tiers.hardware>=3?H.sampleIndex:"",D.sel].join("|");!N&&T===m||(m=T,x.innerHTML=rb(H),f.textContent=`hardware \xB7 ${D.tiers.hardware+1} ${ts.hardware[D.tiers.hardware]}`)}function I(N,H,it){N.addEventListener("pointerdown",T=>{T.preventDefault(),N.setPointerCapture(T.pointerId);let Y=st=>H(st),W=()=>{N.removeEventListener("pointermove",Y),N.removeEventListener("pointerup",W),it()};N.addEventListener("pointermove",Y),N.addEventListener("pointerup",W)})}I(e.querySelector(".hdiv"),N=>{let H=e.getBoundingClientRect();u=Math.max(.12,Math.min(.8,(N.clientY-H.top)/H.height)),d()},()=>Ti.set(t("frac"),u)),E();let v={w:1,h:1},_={a:0,b:Js},P=he("clipPath",{id:`spclip${Math.random().toString(36).slice(2,8)}`},he("defs",{},l)),U=he("rect",{},P),C=he("g",{"clip-path":`url(#${P.id})`},l),V=ts.execution.map((N,H)=>he("rect",{class:"track"},C)),$=he("path",{fill:tn,"fill-opacity":.3},C),z=he("path",{fill:"none",stroke:"#ff7a59","stroke-opacity":.8,"stroke-width":1.2},C),K=he("rect",{fill:tn,"fill-opacity":.22},C),G=Eh.map(N=>{let H=he("rect",{class:"xf u",fill:"#58d68d","data-id":N.id},C);return he("title",{},H).textContent=`${N.what}: ${N.bytes} B ${N.from} -> ${N.to}`,[N,H]}),lt=[],nt=[0,0,0,0,0,0];for(let N of[...Sh].sort((H,it)=>H.t0-it.t0)){let H=he("rect",{class:"u",fill:sb(N,nt[N.tier]++),"data-id":N.id},C);he("title",{},H).textContent=N.name;let it=he("text",{class:"ut"},C);lt.push({u:N,r:H,t:it,label:""})}let mt=he("rect",{fill:"#000","fill-opacity":.38,"pointer-events":"none"},C),Ot=he("rect",{fill:"#000","fill-opacity":.38,"pointer-events":"none"},C),Wt=[0,1].map(()=>he("line",{stroke:"#e3b341","stroke-opacity":.7,"stroke-dasharray":"4 3","pointer-events":"none"},C)),Z=he("rect",{fill:"#fff","fill-opacity":.06,"pointer-events":"none"},C),ut=he("path",{fill:"none",stroke:"#fff","stroke-width":2,"pointer-events":"none"},C),It=he("line",{stroke:"#fff","stroke-width":1.5,"pointer-events":"none"},C),gt=he("rect",{fill:"#fff","fill-opacity":.08,"pointer-events":"none"},C),rt=he("rect",{fill:"#0b0f16","fill-opacity":.82,"pointer-events":"none"},C),pt=he("text",{fill:"#ff7b72","font-size":12,"pointer-events":"none"},C),ot=he("g",{},l),xt=ts.execution.map((N,H)=>{let it=document.createElement("div");return it.className="rl",it.tabIndex=0,it.setAttribute("role","button"),it.textContent=`${H+1} ${N}`,it.style.color=zp[H],it.dataset.band=H,it.title=`zoom the bands to execution tier ${H+1} (${N})`,it.onclick=()=>Ce("execution",H),a.append(it),it}),ct=document.createElement("div");ct.className="rl",ct.style.cssText=`color:${tn};cursor:default;font-size:10.5px;text-transform:none`,ct.textContent="samples",ct.title="100 \xB5s samples, state not stops: fill SMs active avg, line DRAM %",a.append(ct);let Tt=document.createElement("div");Tt.className="rl",Tt.style.cssText="color:#58d68d;cursor:default;font-size:10px;text-transform:none",Tt.textContent="copies",a.append(Tt);let L=[],At=0,vt=0,Ut=0,ft=N=>Ae+(N-_.a)/(_.b-_.a)*(v.w-Ae-Un),Pt=N=>_.a+(N-Ae)/(v.w-Ae-Un)*(_.b-_.a),ht=N=>Math.max(Ae-20,Math.min(v.w+20,N));function A(){v.w=Math.max(200,a.clientWidth),v.h=Math.max(120,a.clientHeight),vt=Math.max(22,Math.round(v.h*.14)),At=$p,Ut=At+vt+2;let N=Ut+Mh+3,H=(v.h-N-Ei)/6;L=ts.execution.map((it,T)=>({y:N+T*H+1.5,h:Math.max(6,H-3)})),U.setAttribute("x",Ae),U.setAttribute("y",0),U.setAttribute("width",v.w-Ae-Un),U.setAttribute("height",v.h),L.forEach((it,T)=>Object.assign(xt[T].style,{top:`${it.y}px`,height:`${it.h}px`})),Object.assign(ct.style,{top:`${At}px`,height:`${vt}px`}),Object.assign(Tt.style,{top:`${Ut}px`,height:`${Mh}px`}),h.style.top="0px"}function y(){L.forEach((wt,Ft)=>{let Jt=V[Ft];Jt.setAttribute("x",Ae),Jt.setAttribute("y",wt.y),Jt.setAttribute("width",v.w-Ae-Un),Jt.setAttribute("height",wt.h)});for(let wt of lt){let Ft=L[wt.u.tier],Jt=wt.u.tier!==2?Ft:{y:wt.u.flow==="f.out"?Ft.y+Ft.h/2:Ft.y,h:Ft.h/2-.5},Ye=ht(ft(wt.u.t0)),Qs=ht(ft(wt.u.t1)),Wr=Math.max(1,Qs-Ye);wt.r.setAttribute("x",Ye),wt.r.setAttribute("y",Jt.y),wt.r.setAttribute("width",Wr),wt.r.setAttribute("height",Jt.h);let An=Math.max(Ae,Ye),is=Math.min(v.w-Un,Qs),tr=is-An,ss=Math.floor((tr-8)/7),kn=tr<34||ss<3||Jt.h<11?"":wt.u.name.length>ss?wt.u.name.slice(0,ss-1)+"\u2026":wt.u.name;kn!==wt.label&&(wt.t.textContent=kn,wt.label=kn),kn&&(wt.t.setAttribute("x",(An+is)/2),wt.t.setAttribute("y",Jt.y+Jt.h/2))}for(let[wt,Ft]of G){let Jt=ht(ft(wt.t0));Ft.setAttribute("x",Jt),Ft.setAttribute("y",Ut),Ft.setAttribute("width",Math.max(3,ht(ft(wt.t1))-Jt)),Ft.setAttribute("height",Mh)}let N=At+vt,H=wt=>N-wt*(vt-2),it=`M${ht(ft(0))},${N}`,T="";for(let wt of Gr){let Ft=ht(ft(wt.t)),Jt=ht(ft(Math.min(Js,wt.t+100)));it+=`L${Ft},${H(wt.smActive/36)}L${Jt},${H(wt.smActive/36)}`,T+=`${T?"L":"M"}${Ft},${H(wt.dram)}L${Jt},${H(wt.dram)}`}$.setAttribute("d",it+`L${ht(ft(Js))},${N}Z`),z.setAttribute("d",T);let[Y,W]=D.bounds,st=ht(ft(Y)),yt=ht(ft(W));mt.setAttribute("x",Ae-20),mt.setAttribute("width",Math.max(0,st-Ae+20)),Ot.setAttribute("x",yt),Ot.setAttribute("width",Math.max(0,v.w-yt));for(let wt of[mt,Ot])wt.setAttribute("y",At),wt.setAttribute("height",v.h-At-Ei);Wt.forEach((wt,Ft)=>{let Jt=Ft?yt:st;wt.setAttribute("x1",Jt),wt.setAttribute("x2",Jt),wt.setAttribute("y1",At),wt.setAttribute("y2",v.h-Ei)});let at=wh();if(Z.style.display=ut.style.display=at?"":"none",at){let wt=ht(ft(at[0])),Ft=ht(ft(at[1])),Jt=L[0].y-2;Z.setAttribute("x",wt),Z.setAttribute("width",Math.max(1,Ft-wt)),Z.setAttribute("y",Jt),Z.setAttribute("height",v.h-Ei-Jt),ut.setAttribute("d",`M${wt},${Jt+8}V${Jt}H${Ft}V${Jt+8}`)}ot.replaceChildren();let Dt=_.b-_.a,Kt=[1,2,5].flatMap(wt=>[1,10,100,1e3,1e4].map(Ft=>wt*Ft)).sort((wt,Ft)=>wt-Ft).find(wt=>wt/Dt*(v.w-Ae-Un)>90)??1e4;for(let wt=Math.ceil(_.a/Kt)*Kt;wt<=_.b;wt+=Kt){let Ft=ft(wt);Ft<Ae||Ft>v.w-Un-470||(he("line",{x1:Ft,x2:Ft,y1:v.h-Ei,y2:v.h-Ei+4,stroke:"#5d6575"},ot),he("text",{x:Ft+3,y:v.h-Ei/2+1,class:"axl"},ot).textContent=Kt>=1e3?`${(wt/1e3).toFixed(Kt>=1e4?0:1)} ms`:hn(wt))}Q()}let k=-1,j=new Set;function Q(){let N=ft(D.t),H=At,it=v.h-Ei;It.setAttribute("x1",N),It.setAttribute("x2",N),It.setAttribute("y1",H),It.setAttribute("y2",it),gt.setAttribute("x",N-4),gt.setAttribute("width",8),gt.setAttribute("y",H),gt.setAttribute("height",it-H);let T=D.head<Js,Y=Math.max(Ae,ft(D.head));rt.setAttribute("x",Y),rt.setAttribute("y",0),rt.setAttribute("width",T?Math.max(0,v.w-Y):0),rt.setAttribute("height",v.h),pt.setAttribute("x",Y+8),pt.setAttribute("y",At+14),pt.textContent=T&&v.w-Y>140?"not recorded yet \u25B8":"";let W=Math.min(Gr.length-1,Math.floor(D.t/100)),st=ht(ft(W*100)),yt=ht(ft(Math.min(Js,W*100+100)));K.setAttribute("x",st),K.setAttribute("width",Math.max(1,yt-st)),K.setAttribute("y",At),K.setAttribute("height",vt)}function J(){Q();let N=new Set(Sh.filter(it=>it.t0<=D.t&&D.t<it.t1).map(it=>it.id));for(let it of lt){let T=j.has(it.u.id),Y=N.has(it.u.id);T!==Y&&(it.r.classList.toggle("on",Y),it.t.classList.toggle("on",Y))}j=N;let H=Math.min(Gr.length-1,Math.floor(D.t/100));H!==k&&(k=H,Rt()),R(!1)}function Rt(){let N=wh(),H=Gr[k]??Gr[0];if(v.w<640){h.innerHTML=N?"<b>"+Ai(N[2].name)+" \xB7 "+hn(N[2].value)+"</b>":"<span>"+hn(D.t)+'</span><span style="color:#ffbe57">'+H.smActive+" SMs \xB7 DRAM "+es(H.dram)+"</span>";return}h.innerHTML=N?`<b>${Ai(N[2].name)}: ${hn(N[2].value)} on this timeline (${Ai(N[2].formula)}) \xB7 ${Ai(bt.REFERENCE_RUN)} sample ${N[2].ref.ms} ms (${Ai(N[2].ref.src)})</b>`:`<span>t = ${hn(D.t)}</span><span style="color:${tn}">100 \xB5s samples \xB7 active SMs (${H.smActive} of 36 now) \xB7 line: DRAM % (${es(H.dram)} now)</span>
         <span style="color:#e3b341">play bounds ${hn(D.bounds[0])} to ${hn(D.bounds[1])}</span><span class="hint">wheel zoom \xB7 drag pan \xB7 double-click fit</span>`}function Mt(){let N=D.tiers.execution,H=ri();l.classList.toggle("mt",H.size>0);for(let it of lt)it.r.classList.toggle("row",it.u.tier===N),it.r.classList.toggle("lit",H.has(it.u.id)),it.r.classList.toggle("sel",it.u.id===D.sel),it.r.classList.toggle("pe",it.u.id===D.playEvent);for(let[it,T]of G)T.classList.toggle("sel",it.id===D.sel),T.classList.toggle("pe",it.id===D.playEvent);V.forEach((it,T)=>it.classList.toggle("cur",T===N)),xt.forEach((it,T)=>it.classList.toggle("on",T===N)),r.textContent=`bands at execution \u203A ${ts.execution[N]} \xB7 hardware \u203A ${ts.hardware[D.tiers.hardware]} \xB7 architecture \u203A ${ts.architecture[D.tiers.architecture]}${D.paired?"":" (independent)"}`,Rt()}let Ct=0;function qt([N,H],it=!0){let T=(H-N)*.06;if(N-=T,H+=T,cancelAnimationFrame(Ct),!it){_.a=N,_.b=H,y();return}let Y=_.a,W=_.b,st=performance.now(),yt=at=>{let Dt=Math.min(1,(at-st)/220),Kt=Dt*Dt*(3-2*Dt);_.a=Y+(N-Y)*Kt,_.b=W+(H-W)*Kt,y(),Dt<1&&(Ct=requestAnimationFrame(yt))};Ct=requestAnimationFrame(yt)}let dt=()=>{let N=wh();return N?[N[0],N[1]]:D.bounds};l.addEventListener("wheel",N=>{N.preventDefault(),cancelAnimationFrame(Ct);let H=l.getBoundingClientRect(),it=Pt(N.clientX-H.left),T=Math.exp(N.deltaY*.0015),Y=(_.b-_.a)*T;Y=Math.max(3,Math.min(Js*1.3,Y));let W=Y/(_.b-_.a);_.a=it-(it-_.a)*W,_.b=_.a+Y,y()},{passive:!1});let _t=null;l.addEventListener("pointerdown",N=>{N.button===0&&(_t={x:N.clientX,a:_.a,b:_.b,moved:!1},l.setPointerCapture(N.pointerId))}),l.addEventListener("pointermove",N=>{if(!_t)return;let H=N.clientX-_t.x;if(!_t.moved&&Math.abs(H)<4)return;_t.moved=!0,l.classList.add("drag"),cancelAnimationFrame(Ct);let it=H/(v.w-Ae-Un)*(_t.b-_t.a);_.a=_t.a-it,_.b=_t.b-it,y()}),l.addEventListener("pointerup",N=>{let H=_t;if(_t=null,l.classList.remove("drag"),!H||H.moved)return;let it=l.getBoundingClientRect(),T=N.clientX-it.left;if(T<Ae)return;let Y=document.elementFromPoint(N.clientX,N.clientY)?.closest?.("[data-id]");Y?fe(Y.dataset.id):sn(Pt(T))}),l.addEventListener("dblclick",()=>qt(dt()));let Bt=D.tiers.execution,Yt=new ResizeObserver(()=>{A(),y()});Yt.observe(a),A();let B=be((N,H)=>{let it=N.tiers.execution!==Bt;Bt=N.tiers.execution,(H.sel||H.metric||H.tiers||H.paired||H.playEvent||H.bounds||H.world)&&Mt(),(H.tiers||H.sel)&&R(!0),it||H.bounds||H.metric&&N.metric?qt(dt(),!H.world):H.metric&&y(),H.t?J():H.head&&Q()});return window.READY||(window.READY=!0),()=>{cancelAnimationFrame(Ct),B(),Yt.disconnect(),g?.(),e.remove()}}var ts,Sh,Gr,Eh,Qy,Js,Fp,tb,Bp,eb,hn,es,Ai,zp,Hp,tn,Vp,Ae,Un,$p,Ei,Mh,kp,nb,Op,Ti,he,ib,sb,wh,ba,Wp=ke(()=>{rn();so();Up();({LADDERS:ts,EXEC:Sh,SAMPLES:Gr,TRANSFERS:Eh,METRICS:Qy,END:Js,byId:Fp,FLOWS:tb,FLOW_COLOR:Bp}=bt),eb="http://www.w3.org/2000/svg",hn=n=>`${(n/1e3).toFixed(3)} ms`,es=n=>`${Math.round(n*100)}%`,Ai=n=>String(n).replace(/[&<>"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[t]),zp=["#5b8def","#3fc1a5","#9aa7b8","#c792ea","#e6c86e","#ff6fae"],Hp={gemm:"#ffb547",attn:"#ff6fae",mem:"#4fd1e8"},tn=_e.hardware,Vp=_e.architecture,Ae=innerWidth<640?84:106,Un=10,$p=20,Ei=20,Mh=12,kp=[["arch","Architecture"],["hw","Hardware"],["split","Split"]],nb=`
.sp2 { position:absolute; inset:0; display:flex; flex-direction:column; background:#0b0e14; font:12px system-ui, sans-serif; }
.sp2 .lens { flex:none; display:flex; flex-direction:column; min-height:0; border-bottom:1px solid var(--line); background:var(--panel); }
.sp2 .lhead { display:flex; align-items:center; gap:8px; padding:3px 8px; border-bottom:1px solid var(--line); font:12px ui-monospace, monospace; }
.sp2 .lhead button { background:none; border:1px solid var(--line); color:var(--dim); font:inherit; padding:2px 10px; border-radius:4px; cursor:pointer; }
.sp2 .lhead button:hover { color:var(--text); }
.sp2 .lhead button.on { color:var(--text); background:#ffffff14; border-color:var(--dim); }
.sp2 .lhead .ctx { color:var(--dim); margin-left:6px; } .sp2 .lhead .note { margin-left:auto; color:#e3b341; }
.sp2 .lbody { flex:1; min-height:0; display:flex; }
.sp2 .pane { min-width:0; min-height:0; display:flex; flex-direction:column; }
.sp2 .pane .ptitle { flex:none; padding:2px 8px; font:11px ui-monospace, monospace; text-transform:uppercase; letter-spacing:.5px; }
.sp2 .pane .pbody { flex:1; min-height:0; overflow:auto; position:relative; }
.sp2 .pane .zc { position:absolute; inset:0; overflow:visible; }
.sp2 .pane .ztag { float:right; color:var(--dim); text-transform:none; letter-spacing:0; }
.sp2 .vdiv { flex:none; width:6px; cursor:col-resize; background:var(--line); }
.sp2 .hdiv { flex:none; height:6px; cursor:row-resize; background:var(--line); }
.sp2 .vdiv:hover, .sp2 .hdiv:hover { background:var(--dim); }
.sp2 .hwsvg { position:absolute; inset:0; width:100%; height:100%; display:block; }
.sp2 .hwsvg text { fill:#e8eef7; font-family:system-ui, sans-serif; font-size:.85px; dominant-baseline:central; pointer-events:none; }
.sp2 .hwsvg text.big { font-size:1.05px; font-weight:700; } .sp2 .hwsvg text.sub { font-size:.72px; fill:#a9b8cc; }
.sp2 .hwsvg text.dark { fill:#0a0f18; font-weight:700; }
.sp2 .hwsvg .pk { cursor:pointer; } .sp2 .hwsvg .pk:hover rect { filter:brightness(1.5); }
.sp2 .hwsvg .pk.sel rect { stroke:${Vp}; stroke-width:.22; }
.sp2 .flow { stroke-linecap:round; stroke-dasharray:.01 1.6; animation:spflow .9s linear infinite; }
@keyframes spflow { to { stroke-dashoffset:-1.61; } }
.sp2 .spine { flex:1; min-height:0; position:relative; }
.sp2 .spine svg { position:absolute; inset:0; width:100%; height:100%; display:block; user-select:none; touch-action:none; }
.sp2 .spine svg.drag { cursor:grabbing; }
.sp2 .u { cursor:pointer; opacity:.5; } .sp2 .u.row { opacity:.85; } .sp2 .u.on { opacity:1; }
.sp2 .u:hover { opacity:1; stroke:#fff; stroke-width:1; }
.sp2 svg.mt .u { opacity:.22; } .sp2 svg.mt .u.lit { opacity:1; stroke:#fff; stroke-width:1.5; }
.sp2 .u.sel { opacity:1; stroke:#fff; stroke-width:2; }
.sp2 .u.pe, .sp2 .xf.pe { stroke:#e3b341; stroke-width:3; opacity:1; }
.sp2 .ut { fill:#0a0f18; font-size:11.5px; font-weight:600; pointer-events:none; dominant-baseline:central; text-anchor:middle; }
.sp2 .ut.on { font-weight:800; }
.sp2 .track { fill:#ffffff08; } .sp2 .track.cur { fill:#ffffff14; }
.sp2 .rl { position:absolute; left:4px; width:${Ae-10}px; display:flex; align-items:center; padding:0 6px; cursor:pointer; border-radius:4px;
  font:11.5px ui-monospace, monospace; text-transform:uppercase; letter-spacing:.3px; border-left:3px solid currentColor; background:#070a10; white-space:nowrap; overflow:hidden; }
.sp2 .rl:hover { background:#1a2333; } .sp2 .rl.on { font-weight:700; color:#fff !important; background:#ffffff1a; }
.sp2 .hl { position:absolute; left:${Ae}px; right:${Un}px; height:${$p}px; display:flex; gap:12px; align-items:center; overflow:hidden;
  white-space:nowrap; font-size:11.5px; color:#a9b8cc; pointer-events:none; }
.sp2 .hl b { color:#fff; background:#ffffff14; padding:0 6px; border-radius:3px; }
.sp2 .axl { fill:#8a90a0; font:10.5px ui-monospace, monospace; dominant-baseline:central; }
.sp2 .legend { position:absolute; right:${Un}px; bottom:2px; font-size:11px; color:#a9b8cc; pointer-events:none; background:#0b0e14; padding:0 4px; }
.sp2 .legend span { margin-left:8px; font-weight:700; }
.sp2 .hl .hint { margin-left:auto; color:#5d6575; }
`,Op=new Map,Ti={get:(n,t)=>Op.get(n)??t,set:(n,t)=>Op.set(n,t)},he=(n,t={},e)=>{let i=document.createElementNS(eb,n);for(let s in t)i.setAttribute(s,t[s]);return e?.append(i),i},ib=(n,t)=>{let e=parseInt(n.slice(1),16),i=s=>Math.round(Math.min(255,s*t)).toString(16).padStart(2,"0");return`#${i(e>>16)}${i(e>>8&255)}${i(e&255)}`},sb=(n,t)=>{let e=n.tier===1||n.tier===2?Bp[n.flow]??"#888888":n.tier===5?Hp[n.gpu.kind]:zp[n.tier];return t%2?ib(e,.82):e},wh=()=>{let n=Qy.find(e=>e.id===D.metric);if(!n)return null;let t=n.inputs.map(e=>Fp.get(e));return[t[0].t0,t.at(-1).t1,n]},ba=n=>{if(n.kernel)return[n.kernel,"at the cursor"];let t=n.exec[4],e=Sh.find(i=>i.tier===5&&i.t0>=D.t&&(!t||i.parent===t.id));return e?[e,`next kernel, starts ${hn(e.t0)}`]:[null,""]}});var Zp={};qr(Zp,{mount:()=>fb});function fb(n){if(!document.getElementById("aw-css")){let $=document.createElement("style");$.id="aw-css",$.textContent=pb,document.head.append($)}n.innerHTML=`<div class="aw">
    <div class="main"></div><div class="strip"></div><svg class="beam"><path/><rect/><circle r="3"/></svg></div>`;let t=n.querySelector(".aw"),e=t.querySelector(".main"),i=t.querySelector(".strip"),s=t.querySelector(".beam"),r=null,o="run",a=document.createElement("div");a.className="arch",e.append(a),r=fs(a,{size:"full"});let l=document.createElementNS(cb,"svg");i.append(l);let h=[0,Xp],c=1,u=new Map,p=null,d=null,g=null,x=null,m=[],f=$=>Ci+($-h[0])/(h[1]-h[0])*(c-Ci-8),w=$=>h[0]+($-Ci)/(c-Ci-8)*(h[1]-h[0]),b=$=>Ma+$*(ns+qp);function M(){c=Math.max(200,i.clientWidth),h=o==="bounds"?D.bounds:[0,Xp];let $=[];hb.forEach(([z,K],G)=>{if($.push(`<text class="lbl" x="6" y="${b(G)+12}">${z}</text>`),K===0)for(let nt of Th.filter(mt=>mt.tier===0))$.push(`<rect class="u" data-id="${nt.id}" x="${f(Math.max(nt.t0,h[0]))}" y="${b(G)+4}" width="${Math.max(1,f(Math.min(nt.t1,h[1]))-f(Math.max(nt.t0,h[0])))}" height="${ns-8}" fill="#3a4150"><title>${nt.name}</title></rect>`);let lt=K===0?Th.filter(nt=>nt.tier===1):Th.filter(nt=>nt.tier===K);for(let nt of lt){if(nt.t1<h[0]||nt.t0>h[1])continue;let mt=Math.max(Ci,f(nt.t0)),Ot=Math.min(c-8,f(nt.t1)),Wt=K===2,Z=b(G)+(Wt&&nt.flow==="f.out"?ns/2:0);$.push(`<rect class="u" data-id="${nt.id}" x="${mt}" y="${Z}" width="${Math.max(1,Ot-mt)}" height="${Wt?ns/2-.5:ns}" fill="${ub(nt)}"><title>${nt.name}</title></rect>`)}if(K===5)for(let nt of ab)nt.t1<h[0]||nt.t0>h[1]||$.push(`<rect class="u" data-id="${nt.id}" x="${f(nt.t0)}" y="${b(G)+ns-5}" width="${Math.max(2,f(nt.t1)-f(nt.t0))}" height="5" fill="${_e.hardware}"><title>${nt.what}</title></rect>`)}),$.push(`<text class="tick" x="${Ci}" y="10">${wa(h[0])}</text>`,`<text class="tick" x="${c-8}" y="10" text-anchor="end">${wa(h[1])}</text>`,`<text class="fit" x="6" y="10" data-fit="1">${o==="run"?"[fit]":"[run]"}</text>`,`<rect class="bounds" y="${Ma-3}" height="${3*(ns+qp)+2}"/>`,'<text class="loop" y="10"></text>',`<rect class="peband" y="${Ma-3}" height="2" width="0"/>`,`<line class="cursor" y1="${Ma-4}" y2="${b(3)}"/>`),l.innerHTML=$.join(""),u=new Map([...l.querySelectorAll("rect.u")].map(z=>[z.dataset.id,z])),p=l.querySelector(".cursor"),d=l.querySelector(".bounds"),g=l.querySelector(".loop"),x=l.querySelector(".peband"),m=[],O(),R()}let O=()=>{if(!d)return;let[$,z]=D.bounds,K=Math.max(Ci,f($)),G=Math.min(c-8,f(z));d.setAttribute("x",K),d.setAttribute("width",Math.max(1,G-K)),g.setAttribute("x",Math.min(K+4,c-200)),g.textContent=D.playing?`\u27F2 looping ${wa($)} \u2013 ${wa(z)}`:""},E=null,R=()=>{if(!p)return;let $=f(D.t);p.setAttribute("x1",$),p.setAttribute("x2",$),m.forEach(([mt,Ot])=>mt.classList.remove(Ot));let z=Re(),K=z.exec[2],G=[[u.get(K?.id),"cur"],[u.get(z.kernel?.id),"cur"],[u.get(D.playEvent),"pe"],[u.get(D.sel),"sel"]].filter(([mt])=>mt);G.forEach(([mt,Ot])=>mt.classList.add(Ot)),m=G;let lt=Ah.get(D.playEvent),nt=x;nt.setAttribute("x",lt?f(lt.t0):0),nt.setAttribute("width",lt?Math.max(2,f(lt.t1)-f(lt.t0)):0),E=D.tiers.architecture>=5&&u.get(z.kernel?.id)||u.get(K?.id)||null};l.addEventListener("click",$=>{if($.target.dataset?.fit)return o=o==="run"?"bounds":"run",M();let z=$.target.dataset?.id;if(z)return fe(z);let K=l.getBoundingClientRect(),G=$.clientX-K.left;G>=Ci&&sn(w(G))});let I=new ResizeObserver(()=>{M(),requestAnimationFrame(C)});I.observe(i),I.observe(e);let[v,_,P]=s.children;function U(){let $=Re(),z=D.tiers.architecture,K=e.querySelector(".arch");if(!K)return null;let G=$.comp,lt=z>=5&&$.kernel?["sw.device",G]:z>=4?[G]:z===3?[$.process,Yp(G,2)]:[Yp(G,2)];for(let nt of lt){let mt=nt&&K.querySelector(`[data-box="${nt}"], [data-id="${nt}"], [data-sel="${nt}"]`);if(mt)return{el:mt,id:nt}}return null}function C(){let $=U();if(!$||!E){s.style.visibility="hidden";return}let z=e.getBoundingClientRect(),K=$.el.getBoundingClientRect();(K.top<z.top||K.bottom>z.bottom)&&($.el.scrollIntoView({block:"nearest",inline:"nearest"}),K=$.el.getBoundingClientRect()),s.style.visibility="";let G=t.getBoundingClientRect(),lt=E.getBoundingClientRect(),nt=lt.left+lt.width/2-G.left,mt=lt.top-G.top,Ot=K.left+K.width/2-G.left,Wt=Math.min(K.bottom,z.bottom)-G.top;_.setAttribute("x",K.left-G.left-2),_.setAttribute("y",K.top-G.top-2),_.setAttribute("width",K.width+4),_.setAttribute("height",K.height+4),v.setAttribute("d",`M${nt},${mt} C${nt},${mt-60} ${Ot},${Wt+60} ${Ot},${Wt}`),P.setAttribute("cx",nt),P.setAttribute("cy",mt)}M();let V=be(($,z)=>{(z.bounds||z.tiers)&&(o==="bounds"?M():O()),z.playing&&O(),(z.t||z.playEvent||z.sel||z.tiers)&&R(),queueMicrotask(C)});return e.addEventListener("scroll",C,!0),()=>{V(),I.disconnect(),r?.()}}var Th,ab,Xp,Ah,lb,cb,Ci,hb,ns,qp,Ma,db,wa,ub,Yp,pb,jp=ke(()=>{rn();so();({EXEC:Th,TRANSFERS:ab,END:Xp,byId:Ah,FLOW_COLOR:lb}=bt),cb="http://www.w3.org/2000/svg",Ci=70,hb=[["request",0],["phase",2],["kernel",5]],ns=18,qp=4,Ma=14,db={gemm:"#ffb547",attn:"#ff6fae",mem:"#4fd1e8"},wa=n=>`${(n/1e3).toFixed(2)} ms`,ub=n=>n.tier===5?db[n.gpu.kind]:lb[n.flow]??"#8a90a0",Yp=(n,t)=>{let e=Ah.get(n);for(;e&&e.tier>t;)e=Ah.get(e.parent);return e?.tier===t?e.id:null},pb=`
.aw { position:absolute; inset:0; display:flex; flex-direction:column; }
.aw .main { flex:1; min-height:0; position:relative; }
.aw .arch { position:absolute; inset:0; overflow:hidden; }
.aw .strip { flex:none; height:90px; border-top:1px solid var(--line); background:#0b0e13; position:relative; }
.aw .strip svg { position:absolute; inset:0; width:100%; height:100%; cursor:crosshair; }
.aw .strip .lbl { fill:var(--dim); font-size:10px; text-transform:uppercase; }
.aw .strip .tick { fill:var(--dim); font-size:9.5px; }
.aw .strip .u { stroke:#0b0e13; stroke-width:.5; cursor:pointer; }
.aw .strip .u:hover { stroke:var(--text); stroke-width:1; }
.aw .strip .u.cur { stroke:#e3b341; stroke-width:1.5; }
.aw .strip .u.pe { stroke:#fff; stroke-width:2; }
.aw .strip .u.sel { stroke:${_e.architecture}; stroke-width:2; }
.aw .strip .bounds { fill:#e3b34114; stroke:#e3b34188; stroke-dasharray:3 3; pointer-events:none; }
.aw .strip .peband { fill:#fff; pointer-events:none; }
.aw .strip .cursor { stroke:#e3b341; stroke-width:1.5; pointer-events:none; }
.aw .strip .loop { fill:#e3b341; font-size:10px; pointer-events:none; }
.aw .strip .fit { fill:var(--dim); font-size:10px; cursor:pointer; } .aw .strip .fit:hover { fill:var(--text); }
.aw .beam { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; overflow:visible; }
.aw .beam path { fill:none; stroke:#e3b341; stroke-width:2; opacity:.75; }
.aw .beam rect { fill:none; stroke:#e3b341; stroke-width:2.5; rx:6; }
.aw .beam circle { fill:#e3b341; }
`});rn();rn();Jr();var ff=`
.sh-blk { display:flex; align-items:center; gap:8px; margin-left:14px; padding-left:14px; border-left:1px solid #263041; min-width:0; }
.sh-blk .rep { color:#fff; font-weight:600; white-space:nowrap; } .sh-blk .run { color:#8fa3bd; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:360px; }
.sh-badge { font-size:11.5px; font-weight:700; letter-spacing:.5px; padding:1px 7px; border-radius:9px; border:1px solid; white-space:nowrap; }
.sh-badge.replay { color:#7cc4ff; border-color:#2e4a6e; } .sh-badge.live { color:#ff7b72; border-color:#f85149; } .sh-badge.compare { color:#d2b8ff; border-color:#b58cff; }
.sh-blk button.op, .sh-blk button.fl { background:#121826; color:#c9d3e0; border:1px solid #263041; border-radius:6px; font:inherit; font-size:12.5px; padding:2px 9px; cursor:pointer; white-space:nowrap; }
.sh-blk button.op:hover { color:#fff; border-color:#3a475c; } .sh-blk button.op.on { background:#2b3a52; color:#fff; }
.sh-blk button.fl.on { color:#ff7b72; border-color:#f85149; }
.sh-blk .ab button { background:none; border:1px solid #3a475c; color:#8fa3bd; font:inherit; font-size:12px; padding:1px 8px; cursor:pointer; }
.sh-blk .ab button:first-child { border-radius:5px 0 0 5px; } .sh-blk .ab button:last-child { border-radius:0 5px 5px 0; border-left:0; }
.sh-blk .ab button.on { color:#d2b8ff; border-color:#b58cff; background:#1d1730; }
.sh-pan { position:fixed; top:36px; left:10px; z-index:40; width:min(980px, calc(100vw - 20px)); max-height:calc(100vh - 60px); overflow:auto;
  background:#0d121b; border:1px solid #2e3a4f; border-radius:8px; box-shadow:0 14px 50px #000c; font:14px/1.45 system-ui, sans-serif; color:#dbe4f0; }
.sh-pan .hd { display:flex; gap:4px; padding:8px 10px; border-bottom:1px solid #1d2635; align-items:center; position:sticky; top:0; background:#0d121b; }
.sh-pan .hd button.tab { background:none; border:0; color:#8fa3bd; font:inherit; padding:4px 12px; border-radius:6px; cursor:pointer; }
.sh-pan .hd button.tab.on { background:#2b3a52; color:#fff; } .sh-pan .hd .x { margin-left:auto; background:none; border:0; color:#8fa3bd; font-size:18px; cursor:pointer; }
.sh-pan .bd { display:grid; grid-template-columns:260px 1fr; min-height:300px; }
.sh-pan .reps { border-right:1px solid #1d2635; padding:6px; }
.sh-pan .reps button { display:block; width:100%; text-align:left; background:none; border:0; color:#cfd8e6; font:inherit; padding:6px 8px; border-radius:6px; cursor:pointer; }
.sh-pan .reps button.on { background:#1b2a40; } .sh-pan .reps button small { display:block; color:#7d8ba0; font-size:12px; }
.sh-pan .main { padding:10px 14px; min-width:0; } .sh-pan h3 { margin:12px 0 6px; font-size:12px; text-transform:uppercase; letter-spacing:.6px; color:#8fa3bd; }
.sh-pan h3:first-child { margin-top:2px; }
.sh-pan .row { display:grid; grid-template-columns:1fr auto auto; gap:10px; align-items:center; padding:6px 8px; border-radius:6px; border:1px solid transparent; font-size:13px; }
.sh-pan .row:hover { border-color:#263041; background:#111827; } .sh-pan .row code { font:12.5px ui-monospace, monospace; color:#cfe3ff; }
.sh-pan .row .m { color:#7d8ba0; font-size:12px; white-space:nowrap; } .sh-pan .row .m.ok { color:#58d68d; }
.sh-pan button.go { background:#1b2a40; color:#cfe3ff; border:1px solid #2e4a6e; border-radius:6px; padding:3px 10px; font:inherit; font-size:12.5px; cursor:pointer; white-space:nowrap; }
.sh-pan button.go:disabled { opacity:.4; cursor:default; } .sh-pan button.go.b { border-color:#b58cff; color:#d2b8ff; background:#1d1730; }
.sh-pan .act { border:1px solid #1d2635; border-radius:8px; padding:10px 12px; margin:8px 0; }
.sh-pan .act .t { font-weight:700; } .sh-pan .act .d { color:#aab6c8; font-size:13px; margin:2px 0 6px; }
.sh-pan .act label { display:grid; grid-template-columns:150px 160px 1fr; gap:8px; align-items:center; font-size:12.5px; margin:4px 0; color:#aab6c8; }
.sh-pan .act input, .sh-pan .act select { background:#070a10; color:#dbe4f0; border:1px solid #2e3a4f; border-radius:5px; padding:2px 6px; font:12.5px ui-monospace, monospace; }
.sh-pan .act input.bad { border-color:#f85149; }
.sh-pan .note { color:#d29922; font-size:12.5px; border:1px dashed #6b5414; border-radius:6px; padding:6px 10px; margin:6px 0 10px; }
.sh-pan .none { color:#7d8ba0; font-style:italic; }
.sh-pan .pick { display:flex; gap:10px; align-items:center; margin:8px 0; flex-wrap:wrap; font-size:13px; }
.sh-pan .pick b { color:#d2b8ff; }
`,cd=document.createElement("style");cd.textContent=ff;document.head.append(cd);var hd={replay:"Replay",live:"Simulating",compare:"Compare"},dd=n=>`${Math.round(n*100)}%`;function ud(n){let t=n.session,e=oi(t.rep),i=Fn(t.run),s=Fn(t.runB),r=t.mode==="live"?`${t.run} \xB7 ${t.live?.action?.label??""}`:t.mode==="compare"?`A ${Bn(i)} ${ai(i)} \xB7 B ${Bn(s)} ${ai(s)}`:i?`${Bn(i)} \xB7 ${ai(i)}`:t.run??"no run";return`<div class="sh-blk">
    <span class="rep" title="${Gt(e?.title)}">${Gt(t.rep)}</span>
    <span class="run" title="${Gt(t.run)}${t.runB?" vs "+Gt(t.runB):""}">${Gt(r)}</span>
    <span class="sh-badge ${t.mode}"><span class="sh-live">${hd[t.mode]}${t.mode==="live"?" "+dd(n.head/bt.END):t.live?.done?" (done)":""}</span></span>
    ${t.mode==="live"?`<button class="fl ${n.follow?"on":""}" data-sh="follow" title="keep the cursor at the newest recorded moment">follow</button>`:""}
    ${t.mode==="compare"?`<span class="ab" title="which run the replay worlds show">${["A","B"].map(o=>`<button data-sh="side" data-v="${o}" class="${(t.side??"A")===o?"on":""}">${o}</button>`).join("")}</span>`:""}
    ${["load","launch","compare"].map(o=>`<button class="op" data-sh="open" data-v="${o}">${o[0].toUpperCase()+o.slice(1)}</button>`).join("")}
  </div>`}var pd=n=>n.session.mode==="live"?`${hd.live} ${dd(n.head/bt.END)}`:null;function fd(n){let t=document.createElement("div");t.className="sh-pan",t.setAttribute("role","dialog"),t.setAttribute("aria-label","Choose a sample run"),t.hidden=!0,document.body.append(t);let e={tab:"load",rep:D.session.rep,a:D.session.run,b:D.session.runB},i=c=>{Object.assign(e,{tab:c,rep:D.session.rep,a:D.session.run,b:D.session.runB}),c==="compare"&&!e.b&&(e.b=ds(e.rep).find(u=>u.id!==e.a)?.id),t.hidden=!1,h(),t.querySelector(".tab.on")?.focus({preventScroll:!0})},s=()=>{let c=t.contains(document.activeElement);t.hidden=!0,c&&requestAnimationFrame(()=>n.querySelector('[data-sh="open"][data-v="'+e.tab+'"]')?.focus({preventScroll:!0}))};n.addEventListener("click",c=>{let u=c.target.closest("[data-sh]");if(!u)return;let{sh:p,v:d}=u.dataset;p==="open"?t.hidden||e.tab!==d?i(d):s():p==="follow"?Qh(!D.follow):p==="side"&&Jh(d)}),document.addEventListener("keydown",c=>{c.key==="Escape"&&!t.hidden&&s()}),document.addEventListener("mousedown",c=>{!t.hidden&&!t.contains(c.target)&&!c.target.closest("[data-sh]")&&s()}),t.addEventListener("click",c=>{let u=c.target.closest("[data-p]");if(!u)return;let{p,v:d}=u.dataset;if(p==="tab")e.tab=d,d==="compare"&&!e.b&&(e.b=ds(e.rep).find(g=>g.id!==e.a)?.id);else{if(p==="close")return s();if(p==="rep")e.rep=d,e.tab!=="compare"&&(e.a=ds(d)[0]?.id??null),e.b=null;else{if(p==="load")return Zh(e.rep,d),s();if(p==="a")e.a=d;else if(p==="b")e.b=d;else{if(p==="compare")return Kh(Fn(e.a).rep,e.a,e.b),s();if(p==="launch"){let g=oi(e.rep).actions.find(m=>m.id===d),x={};for(let m of g.options){let f=t.querySelector(`[data-opt="${d}.${m.id}"]`),w=f.value.trim();if(m.pattern&&!new RegExp(m.pattern).test(w)){f.classList.add("bad"),f.focus();return}x[m.id]=w}return jh(e.rep,g,x),s()}}}}h(),t.querySelector('[data-p="'+p+'"][data-v="'+d+'"]')?.focus({preventScroll:!0})});let r=()=>`<div class="reps">${hs.reps.map(c=>`<button data-p="rep" data-v="${Gt(c.id)}" class="${c.id===e.rep?"on":""}">
    ${Gt(c.id)}<small>${Gt(c.title)} \xB7 ${ds(c.id).length} runs${c.registered?"":" \xB7 replay only"}</small></button>`).join("")}</div>`,o=c=>c.result?`<span class="m ok">TTFT ${li(c.result.client?.ttft_ms)}</span>`:'<span class="m">results not computed</span>';function a(c,u){let p=ds(c);return p.length?[...new Map([["Sample runs",p]])].map(([g,x])=>`<h3>${Gt(g)} \xB7 ${x.length}</h3>`+x.map(m=>`<div class="row"><span><code>${Gt(m.id)}</code> <span class="m">${Bn(m)}</span></span>${o(m)}${u(m)}</div>`).join("")).join(""):`<p class="none">No recorded runs for ${Gt(c)} under its results folder.</p>`}function l(){let c=oi(e.rep);if(e.tab==="load")return a(e.rep,u=>`<button class="go" data-p="load" data-v="${Gt(u.id)}">Replay \u25B8</button>`);if(e.tab==="compare"){let u=p=>`<span style="display:flex;gap:4px"><button class="go ${e.a===p.id?"b":""}" data-p="a" data-v="${Gt(p.id)}">A</button><button class="go ${e.b===p.id?"b":""}" data-p="b" data-v="${Gt(p.id)}">B</button></span>`;return`<div class="pick">A <b>${Gt(e.a??"pick a run")}</b> \xB7 B <b>${Gt(e.b??"pick a run")}</b>
          <button class="go" data-p="compare" ${e.a&&e.b&&e.a!==e.b?"":"disabled"}>Compare \u25B8</button></div>
        <p class="none" style="margin:0 0 4px">The queued sample waits one extra millisecond before scheduling the same request. Compare the results, then switch between A and B in the replay.</p>
        ${a(e.rep,u)}`}return c.registered?`<div class="note">This simulation runs entirely in your browser. It replays sample events without connecting to a model or GPU.</div>
      ${[[c.actions[0].group,c.actions]].map(([u,p])=>`<h3>${Gt(u)}</h3>`+p.map(d=>`<div class="act">
        <div style="display:flex;justify-content:space-between;gap:10px"><span class="t">${Gt(d.label)}</span>
          <span class="m" style="color:#7d8ba0;font-size:12px">24 seconds
          <button class="go" data-p="launch" data-v="${Gt(d.id)}" style="margin-left:8px">Launch \u25B8</button></span></div>
        <div class="d">${Gt(d.description)}</div>
        ${d.options.map(g=>`<label><span>${Gt(g.label)}</span>${g.choices?`<select data-opt="${Gt(d.id)}.${Gt(g.id)}">${g.choices.map(x=>`<option ${x===g.default?"selected":""}>${Gt(x)}</option>`).join("")}</select>`:`<input data-opt="${Gt(d.id)}.${Gt(g.id)}" value="${Gt(g.default??"")}">`}<span>${Gt(g.description)}</span></label>`).join("")}
      </div>`).join("")).join("")}`:`<p class="none">${Gt(c.id)} has no rep.toml, so the runner cannot launch it. Add ${Gt(c.folder)}/rep.toml with its actions to make it launchable. Its recorded runs can still be replayed from Load.</p>`}function h(){t.innerHTML=`<div class="hd">${[["load","Load \xB7 replay"],["launch","Launch \xB7 simulate"],["compare","Compare \xB7 A/B"]].map(([c,u])=>`<button class="tab ${e.tab===c?"on":""}" data-p="tab" data-v="${c}">${u}</button>`).join("")}
      <button class="x" data-p="close" aria-label="close">\xD7</button></div>
      <div class="bd">${r()}<div class="main">${l()}</div></div>`}}rn();var Fe=n=>String(n??"").replace(/[&<>"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[t]),$a=n=>`${Math.round(n*100)}%`,mf={execution:["one request, send to last byte","one scheduler step: prefill or decode","executor phases and request hops","one decoder layer (2 of 24 drawn)","attention, MLP, linear, norm","one kernel with the CPU call that launched it"],hardware:["utilization of every GPU and host (100 \xB5s samples)","the board: CPU, RAM, links, GPU, NVMe, NIC","bytes moving between devices","parts inside a device: SMs, L2, memory controllers, copy engines","one kernel's DRAM and L2 bytes over 36 SMs","warps, shared memory, registers (Nsight Compute)"],architecture:["the fleet: one host today","the host and its containers","containers on the host","processes inside each container","component boxes inside each process","toolkit calls runtime calls device code"]},gf=`
#chrome { background:#070a10; position:relative; font:14px system-ui, sans-serif; color:#dbe4f0; }
.ch-nav { height:34px; display:flex; gap:6px; align-items:center; padding:0 10px; background:#0b0f16ee; border-bottom:1px solid #263041; font-size:13px; color:#c9d3e0; }
.ch-nav button.w { background:none; border:0; font:inherit; color:#8fa3bd; padding:4px 10px; border-radius:6px; cursor:pointer; }
.ch-nav button.w:hover { color:#fff; } .ch-nav button.w.on { background:#2b3a52; color:#fff; }
.ch-nav .pos { margin-left:auto; font-weight:600; color:#fff; white-space:nowrap; } .ch-nav .pos b { color:var(--pc); }
.ch-nav .q { margin-left:10px; background:#121826; color:#c9d3e0; border:1px solid #263041; border-radius:6px; font:inherit; font-size:12px; padding:2px 6px; cursor:pointer; }
.ch-hud { display:flex; gap:24px; padding:10px 16px; align-items:flex-start; }
.ch-focus { min-width:330px; }
.ch-focus .t { font-size:24px; font-weight:700; letter-spacing:.2px; line-height:1.15; }
.ch-focus .d { color:#7d8ba0; font-size:14px; margin-top:4px; max-width:420px; }
.ch-focus .pair { display:flex; align-items:center; gap:8px; margin-top:6px; font-size:12px; color:#7d8ba0; }
.ch-focus .seg { display:flex; } .ch-focus .seg button { background:none; border:1px solid #1d2635; color:#6c7a8e; font:inherit; padding:1px 8px; cursor:pointer; }
.ch-focus .seg button:first-child { border-radius:5px 0 0 5px; } .ch-focus .seg button:last-child { border-radius:0 5px 5px 0; border-left:0; }
.ch-focus .seg button.on { color:#cfd8e6; border-color:#3a475c; background:#121a28; }
.ch-lad { display:grid; grid-template-columns:auto repeat(6,auto); gap:4px 6px; align-items:center; font-size:13px; }
.ch-lad .dn { background:none; border:0; font:inherit; font-weight:700; text-transform:uppercase; font-size:12px; letter-spacing:.6px; padding:0 6px 0 0; cursor:pointer; text-align:left; }
.ch-lad .dn.focus { text-decoration:underline; text-underline-offset:3px; }
.ch-lad .c { background:none; font:inherit; padding:2px 8px; border-radius:5px; color:#6c7a8e; border:1px solid #1d2635; white-space:nowrap; cursor:pointer; text-align:left; }
.ch-lad .c:hover { color:#cfd8e6; }
.ch-lad .c.al { color:#cfd8e6; border-color:#3a475c; }
.ch-lad .c.own { color:var(--dc); border-color:var(--dc); }
.ch-lad .c.on { color:#061018; font-weight:700; }
.ch-now { margin-left:auto; display:grid; grid-template-columns:auto 1fr; gap:4px 10px; font-size:14px; max-width:46%; min-width:0; }
.ch-now .k { font-weight:700; font-size:12px; letter-spacing:.6px; text-transform:uppercase; padding-top:2px; }
.ch-now .v { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.ch-now i { display:inline-block; width:8px; height:8px; border-radius:2px; margin:0 4px 0 2px; }
.ch-keys { position:absolute; right:10px; top:34px; z-index:20; background:#121826; border:1px solid #263041; border-radius:6px; padding:8px 12px; box-shadow:0 8px 30px #000a; font-size:12px; }
.ch-keys table td { padding:1px 10px 1px 0; } .ch-keys td:first-child { color:#ffd36b; white-space:nowrap; }
`;function md(n){let t=document.createElement("style");t.textContent=gf,document.head.append(t);let e=!1;fd(n),n.addEventListener("mousedown",h=>{h.target.closest("button")&&h.preventDefault()}),n.addEventListener("click",h=>{let c=h.target.closest("[data-act]");if(!c)return;let{act:u,dim:p,n:d,w:g}=c.dataset;u==="world"?Pn(g):u==="tier"?Ce(p,Number(d)):u==="focus"?ka(p):u==="paired"?Oa(d==="1"):u==="keys"&&(e=!e,r(D))}),document.addEventListener("keydown",h=>{h.target.closest?.("input, textarea, select")||(h.key==="?"||e&&h.key==="Escape")&&(e=!e,r(D))}),n.addEventListener("change",h=>{if(!h.target.matches("[data-tier-select]"))return;let c=h.target.dataset.tierSelect;Ce(c,Number(h.target.value)),requestAnimationFrame(()=>n.querySelector('[data-tier-select="'+c+'"]')?.focus({preventScroll:!0}))});function i(h){return ar.map(c=>{let u=bt.LADDERS[c].map((p,d)=>'<option value="'+d+'"'+(d===h.tiers[c]?" selected":"")+">"+(d+1)+" "+Fe(p)+"</option>").join("");return'<div style="--tc:'+_e[c]+'"><button class="dn" data-act="focus" data-dim="'+c+'" aria-pressed="'+(h.focus===c)+'">'+c+'</button><select data-tier-select="'+c+'" aria-label="'+c+' tier">'+u+"</select></div>"}).join("")}function s(h){return ar.map(c=>{let u=_e[c],p=h.paired&&c!==h.focus?Ua(h.focus,h.tiers[h.focus],c):-1;return`<button class="dn ${c===h.focus?"focus":""}" data-act="focus" data-dim="${c}" style="color:${u}" title="focus ${c}">${c}</button>`+bt.LADDERS[c].map((d,g)=>{let x=h.tiers[c]===g,m=x&&c===h.focus,f=m?"on":x&&h.paired?"al":x?"own":g===p?"al":"",w=m?`background:${u};border-color:${u}`:`--dc:${u}`;return`<button class="c tier ${f}" aria-pressed="${x}" data-act="tier" data-dim="${c}" data-n="${g}" style="${w}" title="${Fe(c)} tier ${g+1}: ${Fe(d)}">${g+1} ${Fe(d)}</button>`}).join("")}).join("")}function r(h){let c=_e[h.focus];n.innerHTML=`<nav class="ch-nav">
        ${sr.map(([u,p])=>`<button class="w ${h.world===u?"on":""}" aria-pressed="${h.world===u}" data-act="world" data-w="${u}" aria-label="${Fe(p)}">${Fe(p)}</button>`).join("")}
        ${ud(h)}
        <span class="pos" style="--pc:${c}"></span>
        <button class="q" data-act="keys" title="keyboard shortcuts" aria-label="Keys">?</button>
      </nav>
      <div class="ch-hud">
        <div class="ch-focus"><div class="t"><span style="color:${c}">${h.focus}</span> \u203A ${Fe(lr())}</div>
          <div class="d">${Fe(mf[h.focus][h.tiers[h.focus]])}</div>
          <div class="pair"><div class="seg"><button data-act="paired" data-n="1" class="${h.paired?"on":""}" title="a tier change moves the other two to the aligned tier (outlined)">Paired</button><button data-act="paired" data-n="0" class="${h.paired?"":"on"}" title="a tier change moves only that row">Independent</button></div>
            <span>${h.paired?"The three rows move together":"Each row moves separately"}</span></div></div>
        <div class="ch-lad">${s(h)}</div>
        <div class="compact-tiers">${i(h)}</div>
        <div class="ch-now"></div>
      </div>
      ${e?`<div class="ch-keys"><div class="label">Keyboard shortcuts</div><table>${rd.map(([u,p])=>`<tr><td>${Fe(u)}</td><td>${Fe(p)}</td></tr>`).join("")}</table></div>`:""}`,l(h,!0)}let o="",a="";function l(h,c){let u=`<b>${h.focus}</b> \u203A ${Fe(lr())} (${h.tiers[h.focus]+1}/6) \xB7 t = ${(h.t/1e3).toFixed(3)} ms \xB7 ${Ii().length} stops here${h.playing?" \xB7 playing":""}`,p=Re(),d=p.sample,g=p.phases.map(M=>`<i style="background:${bt.FLOW_COLOR[M.flow]}"></i>${Fe(M.name)}`).join(" \u2016 ")||"between units",x=`SMs ${d.smActive}/36 \xB7 DRAM ${$a(d.dram)} \xB7 PCIe ${$a(d.pcie)} \xB7 GPU busy ${$a(d.gpuUtil)}${p.kernel?` \xB7 ${Fe(p.kernel.name)} on ${p.kernel.gpu.sms} SMs`:" \xB7 GPU idle"}${p.transfers.length?` \xB7 copy: ${Fe(p.transfers[0].what)}`:""}`,m=p.archPath.slice(2).map(M=>Fe(bt.byId.get(M)?.name)).join(" \u203A "),f=[["execution",g],["hardware",x],["architecture",m]].map(([M,O])=>`<span class="k" style="color:${_e[M]}">${M}</span><span class="v">${O}</span>`).join("");if((c||u!==o)&&(n.querySelector(".pos").innerHTML=u,o=u),c||f!==a){n.querySelector(".ch-now").innerHTML=f;for(let M of n.querySelectorAll(".ch-now .v"))M.title=M.textContent;a=f}let w=pd(h),b=n.querySelector(".sh-live");w&&b&&b.textContent!==w&&(b.textContent=w)}be((h,c)=>{c.world||c.focus||c.tiers||c.paired||c.session||c.follow?r(h):(c.t||c.playing||c.head)&&l(h,!1)})}rn();Jr();var ee=n=>String(n??"").replace(/[&<>"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[t]),me=(n,t=3)=>(n/1e3).toFixed(t),xf=n=>n>=1e3?`${me(n)} ms`:`${n.toFixed(0)} \xB5s`,_f=n=>`<pre class="json">${ee(JSON.stringify(n,null,2))}</pre>`,qa=n=>`<span class="tag">${ee(n)}</span>`,vf=new Set(bt.ARCH.map(n=>n.id)),yf=new Set(bt.HW.map(n=>n.id)),bf=["#58a6ff","#3fb950","#d29922","#bc8cff","#f778ba"],Mf=["#e0b84a","#58b368","#4a8fe0","#9b6fd6","#d6896f","#e05a7a","#7f8a96"],gd=n=>3+5*(n.tier??6),wf=[.25,.5,1,2,4],Sf={selection:"selected",control:"run"},Ef=`
#bar { display:flex; flex-direction:column; position:relative; font:12px/1.35 system-ui, sans-serif; background:var(--bg); }
#bar button, #bar select { font:inherit; cursor:pointer; }
.b-tabs { display:flex; flex-wrap:wrap; gap:4px; padding:4px 8px; border-bottom:1px solid var(--line); align-items:center; }
.b-tabs button, .b-transport button, .b-transport select { background:var(--panel); color:var(--text); border:1px solid var(--line); border-radius:5px; padding:1px 9px; }
.b-tabs button.on { border-color:#5e81ac; background:#5e81ac; color:#fff; }
.b-tabs .b-hist { padding:1px 7px; } .b-tabs .b-hist:disabled { opacity:.35; cursor:default; }
.b-tabs .b-hist + .b-hist { margin-right:8px; }
.b-tabs .sp { flex:1; min-width:0; color:var(--dim); font-size:11px; text-align:right; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.b-body { flex:1; min-height:0; overflow:auto; padding:6px 12px 10px; }
.b-transport { display:flex; align-items:center; gap:6px; flex-wrap:wrap; padding:4px 8px 2px; border-top:1px solid var(--line); }
.b-transport button.on { border-color:#ffd36b; color:#ffd36b; }
.b-transport label { color:var(--dim); }
.b-grain { color:#9fc3ff; margin-left:6px; }
.b-tlabel { font-family:ui-monospace, monospace; font-size:12px; flex:1 1 0; min-width:120px; text-align:right; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.b-strips { padding:0 8px 6px; display:grid; gap:3px; }
.b-strips svg { width:100%; display:block; border-radius:3px; background:#101216; }
.b-over { height:14px; cursor:pointer; } .b-detail { height:40px; cursor:crosshair; touch-action:none; }
.b-strips line, .b-strips rect.mk { vector-effect:non-scaling-stroke; }
.b-grip { position:absolute; z-index:5; }
body.dock-bottom .b-grip { left:0; right:0; top:-3px; height:6px; cursor:ns-resize; }
body.dock-right .b-grip { top:0; bottom:0; left:-3px; width:6px; cursor:ew-resize; }
.b-grip:hover { background:#5e81ac; }
body.dock-closed .b-tabs, body.dock-closed .b-body, body.dock-closed .b-grip, body.dock-closed .b-over { display:none; }
body.dock-closed .b-detail { height:24px; }
body.dock-closed.dock-right #bar .b-strips, body.dock-closed.dock-right .b-transport > :not(.b-collapse) { display:none; }
body.dock-closed.dock-right .b-transport { border:0; padding:4px 2px; }
body.dock-bottom #bar { flex-direction:column; }
.b-body h3 { font-size:13px; margin:2px 0 6px; } .b-body p { margin:4px 0; }
.b-body .cols { display:grid; grid-template-columns:repeat(auto-fit, minmax(340px, 1fr)); gap:4px 20px; }
.b-body table { border-collapse:collapse; }
.b-body table.kv td { padding:1px 10px 1px 0; border-bottom:1px solid #22262e; white-space:nowrap; } .b-body table.kv td:first-child { color:var(--dim); }
.b-body table.rows { width:100%; }
.b-body table.rows th { text-align:left; color:var(--dim); font-weight:500; border-bottom:1px solid var(--line); padding:2px 8px 2px 0; position:sticky; top:-6px; background:var(--bg); white-space:nowrap; }
.b-body table.rows td { border-bottom:1px solid #22262e; padding:1px 8px 1px 0; vertical-align:top; }
.b-body tr.on td { background:#3a3220; } .b-body tr.sel td { box-shadow:inset 0 0 0 1px #fff; } .b-body tr.past td { color:#c5ccd6; }
.b-body tr[data-sel] { cursor:pointer; } .b-body tr[data-sel]:hover td { background:#ffffff0a; }
.b-body th.num { text-align:right; } .b-body td.num { text-align:right; font-family:ui-monospace, monospace; white-space:nowrap; }
.b-body code, .b-body pre { font-family:ui-monospace, monospace; font-size:11px; }
.b-body .tag { font-size:10px; padding:0 5px; border-radius:8px; border:1px solid var(--line); color:var(--dim); white-space:nowrap; }
.label { color:var(--dim); font-size:11px; text-transform:uppercase; margin:8px 0 4px; } .label:first-child { margin-top:0; }
.dim, .muted { color:var(--dim); }
a.go { color:#9fc3ff; cursor:pointer; text-decoration:none; } a.go:hover { text-decoration:underline; } a.go.on { color:#ffd36b; }
a.seek { color:#ffd36b; cursor:pointer; margin-left:3px; }
ol.path { margin:2px 0; padding-left:18px; } ol.path li::marker { color:var(--dim); }
.chips { display:flex; flex-wrap:wrap; gap:3px; margin-bottom:6px; } .chips span { background:#1d2633; border:1px solid #2d5a8a; border-radius:3px; padding:0 4px; font-size:11px; font-family:ui-monospace, monospace; }
pre.json, pre.payload { background:var(--panel); border:1px solid var(--line); border-radius:4px; padding:6px; max-height:30vh; overflow:auto; white-space:pre-wrap; overflow-wrap:anywhere; margin:0 0 6px; }
table.sched td, table.sched th { padding:1px 6px; border-bottom:1px solid var(--line); text-align:left; }
table.metrics { width:100%; margin-top:6px; } table.metrics td, table.metrics th { text-align:left; padding:2px 8px 2px 0; border-bottom:1px solid var(--line); white-space:nowrap; }
table.metrics th { color:var(--dim); font-weight:normal; } table.metrics tr[data-m] { cursor:pointer; } table.metrics tr.on td { color:#9fc3ff; }
table.metrics th.scr, table.metrics td.scr { background:#58a6ff10; } table.metrics th.ref, table.metrics td.ref { background:#3fb95010; }
table.metrics tr.on td.inp a { color:#f778ba; }
.meter { display:inline-block; width:80px; height:6px; background:var(--line); border-radius:3px; overflow:hidden; vertical-align:middle; } .meter span { display:block; height:100%; background:#58a6ff; }
.card { background:var(--panel); border:1px solid var(--line); border-left:4px solid var(--up); border-radius:4px; padding:6px 8px; margin-top:6px; }
.card .title { font-weight:600; display:flex; gap:6px; align-items:center; } .card .state { margin-left:auto; font-weight:normal; color:var(--dim); }
.card .image { color:var(--dim); font-size:11px; }
.pdot { display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:4px; }
.segbar { display:flex; height:22px; margin:4px 0; } .seg { color:#0f1115; font-size:10px; overflow:hidden; cursor:pointer; padding-left:2px; white-space:nowrap; }
.seg.on { outline:2px solid #fff; outline-offset:-2px; }
.segleg { display:flex; flex-wrap:wrap; gap:4px 12px; font-size:11px; color:var(--dim); } .segleg i { display:inline-block; width:10px; height:10px; margin-right:4px; vertical-align:middle; }
.b-body details { border:1px solid var(--line); border-radius:6px; padding:6px; margin-bottom:8px; } .b-body summary { cursor:pointer; }
.b-cp { display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:8px; }
.b-cp .ph { border:1px dashed var(--line); border-radius:6px; padding:8px; } .b-cp .ph b { display:block; }
.b-cp .ph .tg { color:var(--starting); font-size:11px; }
`;function Tf(n){return n?vf.has(n.id)?{dim:"architecture",tier:bt.LADDERS.architecture[n.tier]}:yf.has(n.id)?{dim:"hardware",tier:bt.LADDERS.hardware[n.tier]}:n.id.startsWith("x")?{dim:"hardware",tier:"transfer (kernel traffic)"}:{dim:"execution",tier:bt.LADDERS.execution[n.tier]}:null}var De=(n,t)=>`<a role="button" tabindex="0" class="go ${n===D.sel?"on":""}" data-sel="${ee(n)}">${ee(t??bt.byId.get(n)?.name??n)}</a>`,Ya=n=>`<a role="button" tabindex="0" class="seek" data-seek="${n}" title="move the cursor here">\u21A6</a>`,dr=n=>{let t=[];for(let e=bt.byId.get(n);e;e=bt.byId.get(e.parent))t.unshift(e);return t};function Af(n){let t=s=>`<div class="chips">${s.map(r=>`<span>${ee(r)}</span>`).join("")}</div>`,e=[],i={...n};for(let s of["token_ids","prompt_token_ids","new_token_ids"])Array.isArray(n[s])&&(e.push(`<div class="label">${s} (${n[s].length})</div>${t(n[s])}`),delete i[s]);typeof n.text=="string"&&(e.push(`<div class="label">templated text (what the tokenizer reads)</div><pre class="payload">${ee(n.text)}</pre>`),delete i.text);for(let s of["body","new_text","headers"])typeof n[s]=="string"&&(e.push(`<div class="label">${s}</div><pre class="payload">${ee(n[s])}</pre>`),delete i[s]);return Array.isArray(n.events)&&(e.push(`<div class="label">SSE events</div><pre class="payload">${ee(n.events.join(""))}</pre>`),delete i.events),Array.isArray(n.table)&&(e.push(`<div class="label">scheduler decision</div><table class="sched"><tr><th>cid</th><th>state</th><th>prompt</th><th>KV blocks</th></tr>
      ${n.table.map(s=>`<tr><td>${s.cid}</td><td>${ee(s.state)}</td><td>${s.prompt_len}</td><td>${s.kv_blocks}</td></tr>`).join("")}</table>`),delete i.table),Object.keys(i).length&&e.push(_f(i)),e.join("")}function Cf(n){let t=n.gpu;return`<table class="kv">
    <tr><td>grid</td><td>${t.grid} blocks</td></tr><tr><td>SMs</td><td>${t.sms} of 36</td></tr>
    <tr><td>DRAM</td><td>${t.dramMB} MB</td></tr><tr><td>L2</td><td>${t.l2MB} MB</td></tr>
    <tr><td>occupancy</td><td>${(t.occ*100).toFixed(0)}% <span class="meter"><span style="width:${t.occ*100}%"></span></span></td></tr>
    <tr><td>kind</td><td>${t.kind}</td></tr><tr><td>profiled</td><td>${t.profiled?"yes (Nsight Compute)":"no"}</td></tr>
    <tr><td>launch call</td><td><code>${ee(n.launch)}</code> at ${me(n.cpuT)} ms (CPU), runs ${me(n.t0-n.cpuT)} ms later</td></tr></table>`}function vd(n,t){let e=i=>(i/1048576).toFixed(0);return`<div class="card"><div class="title">${ee(n.service)}<span class="state">${n.state}${n.health?` \xB7 ${n.health}`:""}</span></div>
    <div class="image">${ee(n.image)} \xB7 ${ee(n.project)}</div>
    <div>cpu ${n.cpu[t].toFixed(1)}% \xB7 mem ${e(n.mem[t])} / ${e(n.memLimit)} MiB${n.rx?` \xB7 rx ${n.rx[t].toFixed(0)} tx ${n.tx[t].toFixed(0)} B/s`:""}</div>
    ${n.gpu?`<div style="color:#9fc3ff">GPU held: ${n.gpu.mib} MiB \xB7 ${ee(n.gpu.program)} pid ${n.gpu.pid} \xB7 util ${n.gpu.util[t].toFixed(0)}%</div>`:""}</div>`}var Rf={key:"selected",label:"Selected",deps:n=>{let t=bt.CONTAINERS.some(e=>e.id===n.sel);return[n.sel,t?Re().sampleIndex:0]},render(n,t){let e=bt.byId.get(t.sel);if(!e){n.innerHTML='<p class="muted">Nothing selected. Step with \u2190 \u2192, click a stop on the timeline, a tier, or a thing in the world.</p>';return}let i=Tf(e),s=e.t0!=null?`<div>at <b>${me(e.t0)} ms</b> from send${e.t1!=null?`, lasts <b>${me(e.t1-e.t0)} ms</b> (${(e.t1-e.t0).toFixed(0)} \xB5s)`:""} ${Ya(e.t0)}</div>`:"",r=[`<div class="label" style="color:${_e[i.dim]}">${i.dim} \xB7 ${ee(i.tier)}</div><h3>${ee(e.name??e.what)}</h3>${s}`],o=[],a=e.comp&&bt.PAYLOADS[e.comp];if(a&&o.push(`<div class="label">payload at ${ee(bt.byId.get(e.comp)?.name)} ${qa("scratch, I02A request shape")}</div>${Af(a)}`),e.gpu&&o.unshift(`<div class="label">kernel</div>${Cf(e)}`),i.dim==="execution"){r.push(`<div class="label">up the execution ladder</div><ol class="path">${dr(e.id).map(h=>`<li><span class="dim">${bt.LADDERS.execution[h.tier]}</span> ${De(h.id)}</li>`).join("")}</ol>`);let l=bt.processOf(e.comp);e.flow&&r.push(`<div class="label">flow</div><div><span class="pdot" style="background:${bt.FLOW_COLOR[e.flow]}"></span>${ee(bt.FLOWS.find(([h])=>h===e.flow)[1])}</div>`),r.push(`<div class="label">architecture: where it runs</div><ol class="path">${dr(e.comp).filter(h=>h.tier>=2).map(h=>`<li><span class="dim">${bt.LADDERS.architecture[h.tier]}</span> ${De(h.id)}</li>`).join("")}</ol>`),r.push(`<div class="label">hardware it ran on</div><div>${e.hw.map(h=>De(h)).join(" \xB7 ")}</div>`)}if(e.from&&r.push(`<table class="kv"><tr><td>from</td><td>${De(e.from)}</td></tr><tr><td>to</td><td>${De(e.to)}</td></tr><tr><td>bytes</td><td>${e.bytes} B</td></tr></table>`),i.dim!=="execution"&&e.parent&&r.push(`<div class="label">parents</div><ol class="path">${dr(e.id).slice(0,-1).map(l=>`<li>${De(l.id)}</li>`).join("")}</ol>`),i.dim==="architecture"){let l=bt.CONTAINERS.find(c=>c.id===e.id);l&&o.push(vd(l,Re().sampleIndex));let h=bt.EXEC.filter(c=>c.tier===2&&dr(c.comp).some(u=>u.id===e.id));h.length&&o.push(`<div class="label">phases here (${h.length})</div><div>${h.map(c=>De(c.id,`${me(c.t0)} ${c.name}`)).join("<br>")}</div>`)}n.innerHTML=`<div class="cols"><div>${r.join("")}</div><div>${o.join("")}</div></div>`}};function xd(n){let t=n.sample,e=r=>`<span class="meter"><span style="width:${Math.round(r*100)}%"></span></span> ${Math.round(r*100)}%`,i=n.archPath.find(r=>bt.byId.get(r)?.tier===2),s=bt.CONTAINERS.find(r=>r.id===i);return`<div class="label" style="color:${_e.hardware}">hardware \xB7 sample ${n.sampleIndex}, every 100 <span style="text-transform:none">\xB5s</span> (state, not a stop)</div>
    <table class="kv"><tr><td>SM active</td><td>${t.smActive}/36</td></tr><tr><td>GPU util</td><td>${e(t.gpuUtil)}</td></tr>
      <tr><td>DRAM bw</td><td>${e(t.dram)}</td></tr><tr><td>PCIe</td><td>${e(t.pcie)}</td></tr><tr><td>CPU</td><td>${e(t.cpu)}</td></tr>
      <tr><td>VRAM</td><td>${t.vramGiB} GiB</td></tr></table>${s?vd(s,n.sampleIndex):""}`}var Pf={key:"cursor",label:"At cursor",deps:n=>{let t=Re();return[n.sel,t.phases.map(e=>e.id).join(),t.exec.map(e=>e?.id).join(),t.kernel?.id,t.transfers.map(e=>e.id).join(),t.archPath.join()]},render(n,t){let e=Re(),i=e.process,s=e.exec.map((r,o)=>`<tr><td>${bt.LADDERS.execution[o]}</td><td>${r?De(r.id):"\u2013"}</td></tr>`).join("");n.innerHTML=`<div class="cols"><div>
        <h3><span class="ac-t">${me(t.t,3)}</span> ms <span class="muted">from send \xB7 everything true at the cursor</span></h3>
        <div class="label" style="color:${_e.execution}">execution</div><table class="kv">${s}</table>
        <div class="label">flows running now</div><div>${e.phases.map(r=>`<div><span class="pdot" style="background:${bt.FLOW_COLOR[r.flow]}"></span>${De(r.id)}</div>`).join("")||"\u2013"}</div>
        <div class="label" style="color:${_e.architecture}">architecture</div>
        <ol class="path">${e.archPath.map(r=>`<li>${De(r)}</li>`).join("")}</ol>
      </div><div>
        <table class="kv"><tr><td>kernel</td><td>${e.kernel?De(e.kernel.id):"none running"}</td></tr>
          <tr><td>transfer</td><td>${e.transfers.map(r=>De(r.id,`${r.what}, ${r.bytes} B`)).join("<br>")||"none in flight"}</td></tr></table>
        <div class="ac-smp" data-i="${e.sampleIndex}">${xd(e)}</div></div></div>`},tick(n,t){n.querySelector(".ac-t").textContent=me(t.t,3);let e=n.querySelector(".ac-smp"),i=Re();e&&Number(e.dataset.i)!==i.sampleIndex&&(e.dataset.i=i.sampleIndex,e.innerHTML=xd(i))}};function Ga(n){let t=Object.fromEntries(bt.METRICS.map(i=>[i.id,i])),e=i=>n(t[i]);return[["server + network outside engine",e("ttft.wire")-e("ttft.engine"),"ttft.wire","TTFT wire - TTFT engine"],["engine queue",e("queue"),"queue","Queue"],["prefill",e("prefill"),"prefill","Prefill forward"],["engine rest (sample, emit)",e("ttft.engine")-e("queue")-e("prefill"),"ttft.engine","TTFT engine - queue - prefill"],["client receive",e("ttft.client")-e("ttft.wire"),"ttft.client","TTFT client - TTFT wire"]].map(([i,s,r,o],a)=>({name:i,value:Math.max(0,s),id:r,formula:o,color:bf[a]}))}function _d(n,t){let e=t.reduce((i,s)=>i+s.value,0);return`<div class="label">${n}</div><div class="segbar">${t.map(i=>`<span class="seg ${D.metric===i.id?"on":""}" data-m="${i.id}"
      style="width:${100*i.value/e}%;background:${i.color}" title="${ee(i.name)} = ${ee(i.formula)}: ${me(i.value)} ms">${me(i.value)} ms</span>`).join("")}</div>
    <div class="dim">client TTFT ${me(e)} ms = the ${t.length} segments above (click one)</div>`}var If={key:"metrics",label:"Metrics",deps:n=>[n.metric,n.sel],render(n,t){let e=t.metric,i=bt.METRICS.map(s=>`<tr role="button" tabindex="0" data-m="${s.id}" class="${e===s.id?"on":""}">
      <td>${ee(s.name)}</td><td>${ee(s.clock)}</td><td><code>${ee(s.formula)}</code></td>
      <td class="scr">${me(s.value)} ms <span class="dim">(${s.value.toFixed(0)} \xB5s)</span></td>
      <td class="inp">${s.inputs.map(r=>De(r,bt.byId.get(r).name.slice(0,28))).join("<br>")}</td>
      <td class="ref">${s.ref.ms.toFixed(3)} ms</td><td class="ref dim">${ee(s.ref.src)}</td></tr>`).join("");n.innerHTML=`<p class="muted">Select a metric or segment to highlight the events used in its calculation.
      The run's results, lessons and key moments: <a role="button" tabindex="0" class="go" data-world="rep">Rep overview \u25B8</a></p>
      <div class="cols"><div>${_d("TTFT split \xB7 <span style='color:#58a6ff'>scratch</span> (this timeline)",Ga(s=>s.value))}</div>
      <div>${_d(`TTFT split \xB7 <span style='color:#3fb950'>sample</span> (run ${ee(bt.REFERENCE_RUN)})`,Ga(s=>s.ref.ms*1e3))}</div></div>
      <div class="segleg">${Ga(s=>s.value).map(s=>`<span><i style="background:${s.color}"></i>${ee(s.name)} = ${ee(s.formula)}</span>`).join("")}</div>
      <table class="metrics"><tr><th>metric</th><th>clock</th><th>formula</th><th class="scr">scratch value (this timeline)</th><th>inputs (click)</th>
        <th class="ref" colspan="2">other sample, run ${ee(bt.REFERENCE_RUN)} \xB7 source</th></tr>${i}</table>
      <p class="dim">Both samples use the same GPU work. The queued run waits one extra millisecond before the scheduler admits the request.</p>`}},ur=bt.EXEC.filter(n=>n.tier===1).map(n=>{let t=bt.EXEC.filter(i=>i.parent===n.id&&i.tier===2),e=i=>t.find(s=>i.test(s.name));return{it:n,engine:e(/^sample \(greedy\)/),wire:e(/^network: SSE frame/),client:e(/^SDK yields the token/)}}),Lf={key:"tokens",label:"Tokens",deps:n=>[n.sel],render(n){let t=bt.EXEC.find(i=>i.tier===0).t0,e=bt.PAYLOADS["b.detokenize"]?.new_text??"\u2026";n.innerHTML=`<p><b>request</b> \xB7 ${ur.length} tokens drawn \xB7 each read on three clocks: engine (sample done), wire (SSE frame on eth0), client (SDK yields).
        Text: <code>${ee(JSON.stringify(e))}</code> ${qa("scratch: one payload for every token")}</p>
      <table class="rows tokens"><tr><th>#</th><th>iteration</th><th class="num">engine: sample done</th><th class="num">wire: SSE frame</th><th class="num">client: SDK yields</th>
        <th class="num">client gap to previous</th><th class="num">wire \u2212 engine</th><th class="num">client \u2212 wire</th><th></th></tr>
      ${ur.map(({it:i,engine:s,wire:r,client:o},a)=>`<tr data-row="${o.id}" data-t="${s.t0}">
        <td>${a+1}</td><td>${De(i.id,i.name.split(":")[0])}</td>
        <td class="num">${De(s.id,`${me(s.t1-t)} ms`)}</td><td class="num">${De(r.id,`${me(r.t0-t)} ms`)}</td>
        <td class="num">${De(o.id,`${me(o.t1-t)} ms`)}</td>
        <td class="num">${a?`${me(o.t1-ur[a-1].client.t1)} ms`:"TTFT"}</td>
        <td class="num">${me(r.t0-s.t1)} ms</td><td class="num">${me(o.t1-r.t0)} ms</td>
        <td>${Ya(s.t0)}</td></tr>`).join("")}</table>
      <p class="muted">Times from send on the scratch timeline. The row lights when the cursor has reached that token's sample.</p>`},tick(n,t){let e=null;for(let i of n.querySelectorAll("tr[data-row]")){let s=Number(i.dataset.t)<=t.t;i.classList.toggle("past",s),i.classList.remove("on"),s&&(e=i)}e?.classList.add("on")}},Wa=bt.EXEC.filter(n=>n.tier===5).sort((n,t)=>n.t0-t.t0),yd={key:"kernels",label:"Kernels",deps:()=>[],render(n,t){let e=(i,s)=>dr(i.id).find(r=>r.tier===s);n.innerHTML=`<p><b>${Wa.length} kernels</b> \xB7 ${ur.length} iterations \xD7 2 drawn decoder layers + LM head \xB7 ${Wa.filter(i=>i.gpu.profiled).length} profiled (iteration 2) \xB7 click a row to select it</p>
      <table class="rows kernels"><tr><th>#</th><th>iteration</th><th>layer</th><th>module</th><th>kernel</th><th class="num">\xB5s</th><th class="num">grid</th><th class="num">SMs</th>
        <th class="num">DRAM MB</th><th class="num">L2 MB</th><th class="num">occupancy</th><th>profiled</th><th>launch</th><th></th></tr>
      ${Wa.map((i,s)=>{let r=i.gpu,o=e(i,3);return`<tr role="button" tabindex="0" data-sel="${i.id}" data-row="${i.id}"><td>${s+1}</td><td>${e(i,1).name.split(":")[0].replace("iteration ","")}</td><td>${o?o.name.split(" ")[2]:"\u2013"}</td>
          <td>${ee(e(i,4).name)}</td><td>${ee(i.name)}</td><td class="num">${(i.t1-i.t0).toFixed(0)}</td><td class="num">${r.grid}</td><td class="num">${r.sms}/36</td>
          <td class="num">${r.dramMB}</td><td class="num">${r.l2MB}</td><td class="num">${(r.occ*100).toFixed(0)}%</td><td>${r.profiled?"yes":"no"}</td>
          <td><code>${ee(i.launch)}</code> <span class="muted">@ ${me(i.cpuT)} ms</span></td><td>${Ya(i.t0)}</td></tr>`}).join("")}</table>`,yd.tick(n,t)},tick(n,t){let e=Re().kernel?.id;for(let i of n.querySelectorAll("tr[data-row]"))i.classList.toggle("on",i.dataset.row===e),i.classList.toggle("sel",i.dataset.row===t.sel)}};function Df(n){let t=n.session,e=oi(t.rep),i=(s,r)=>{let o=Fn(s);return`<tr><td>${r}</td><td><code>${Gt(s)}</code> ${o?`${Gt(ai(o))} \xB7 ${Bn(o)}${o.result?"":" \xB7 results not computed"}`:""}</td></tr>`};return`<table class="kv"><tr><td>mode</td><td>${t.mode}${t.mode==="live"?` \xB7 recorded ${Math.round(100*n.head/bt.END)}% \xB7 simulated`:""}</td></tr>
    <tr><td>rep</td><td>${Gt(t.rep)} \xB7 ${Gt(e?.title)}</td></tr>
    ${t.mode==="compare"?i(t.run,"run A")+i(t.runB,"run B"):i(t.run,"run")}
    ${t.mode==="live"?`<tr><td>action</td><td>${Gt(t.live?.action?.label)} ${Gt(JSON.stringify(t.live?.options??{}))}</td></tr>`:""}</table>
    <p><a role="button" tabindex="0" class="go" data-world="rep">Rep overview \u25B8</a> <span class="muted">results, lessons, key moments</span></p>`}var Nf={key:"run",label:"Run",deps:n=>[n.session],render(n,t){let e=bt.LADDERS.execution.map((i,s)=>`${bt.EXEC.filter(r=>r.tier===s).length} ${i}`).join(" \xB7 ");n.innerHTML=`<div class="cols"><div>
        <h3>scratch run <span class="muted">synthetic request</span></h3>
        <table class="kv"><tr><td>model</td><td>Qwen-like, 2 of 24 decoder layers drawn</td></tr>
          <tr><td>request</td><td>${ee(bt.EXEC.find(i=>i.tier===0).name)}</td></tr>
          <tr><td>iterations</td><td>${ur.length} (prefill, then decode)</td></tr><tr><td>length</td><td>${me(bt.END)} ms</td></tr>
          <tr><td>units</td><td>${e}</td></tr><tr><td>transfers</td><td>${bt.TRANSFERS.length}</td></tr>
          <tr><td>samples</td><td>${bt.SAMPLES.length}, every 100 \xB5s (state, not stops)</td></tr>
          <tr><td>containers</td><td>${bt.CONTAINERS.map(i=>ee(i.service)).join(", ")}</td></tr></table>
      </div><div>
        <h3>other sample <span class="muted">comparison</span></h3>
        <table class="kv"><tr><td>run</td><td><code>${ee(bt.REFERENCE_RUN)}</code></td></tr>
          ${bt.METRICS.map(i=>`<tr><td>${ee(i.name)}</td><td>${i.ref.ms.toFixed(3)} ms ${qa(i.ref.src)}</td></tr>`).join("")}</table>
        <p class="muted">The queued run adds one millisecond before the first scheduler step.</p>
      </div></div>
      <div class="label">session \xB7 opened from the header (Load, Launch, Compare)</div><div class="b-cp">${Df(t)}</div>`}},Xa=[Rf,Pf,If,Lf,yd,Nf],Uf=n=>Xa.find(t=>t.key===(Sf[n.dock.tab]??n.dock.tab))??Xa[0];function bd(n){let t=document.createElement("style");t.textContent=Ef,document.head.append(t),n.innerHTML=`<div class="b-grip" title="drag to resize"></div>
    <div class="b-tabs" role="tablist" aria-label="Trace inspector"><button data-act="hist-back" class="b-hist" aria-label="Back" title="back to the previous selection and tab ([)">\u2190</button><button data-act="hist-fwd" class="b-hist" aria-label="Forward" title="forward again (])">\u2192</button>${Xa.map(v=>`<button role="tab" data-act="tab" data-tab="${v.key}">${v.label}</button>`).join("")}
      <span class="sp"></span><button data-act="pos" class="b-pos"></button><button data-act="big" title="enlarge or shrink the bar" aria-label="enlarge or shrink the bar">\u2922</button></div>
    <div class="b-body" role="tabpanel" tabindex="0" aria-label="Inspector details"></div>
    <div class="b-transport">
      <button class="b-collapse" aria-label="Toggle inspector" data-act="open"></button>
      <button data-act="back" aria-label="Step back" title="previous stop of the focused tier (\u2190)">\u25C0</button>
      <button data-act="play" class="b-play" aria-label="Play"></button>
      <button data-act="next" aria-label="Step forward" title="next stop of the focused tier (\u2192)">\u25B6|</button>
      <label>pace <select class="b-pace" aria-label="Pace" title="events: visit every event in the bounds \xB7 time: real time across the bounds (T)">
        <option value="events">events</option><option value="time">time</option></select></label>
      <label>rate <select class="b-rate" aria-label="Rate">${wf.map(v=>`<option value="${v}">\xD7${v}</option>`).join("")}</select></label>
      <span class="b-grain"></span><span class="b-tlabel"></span></div>
    <div class="b-strips"><svg class="b-over" aria-label="Run overview" preserveAspectRatio="none"></svg>
      <svg class="b-detail" aria-label="Timeline" preserveAspectRatio="none"></svg></div>`;let e=v=>n.querySelector(v),i=e(".b-tabs"),s=e(".b-body"),r=e(".sp"),o=e(".b-grip"),a=e(".b-play"),l=e(".b-pace"),h=e(".b-rate"),c=e(".b-grain"),u=e(".b-tlabel"),p=e(".b-over"),d=e(".b-detail"),g=null,x=[0,bt.END],m=null,f={h:null,w:null};n.addEventListener("mousedown",v=>{v.target.closest("button")&&v.preventDefault()}),n.addEventListener("click",v=>{let _=v.target.closest("[data-world]");if(_){v.stopPropagation(),Pn(_.dataset.world);return}let P=v.target.closest("[data-seek]");if(P){v.stopPropagation(),sn(Number(P.dataset.seek));return}let U=v.target.closest("[data-sel]");if(U){v.stopPropagation(),fe(U.dataset.sel);return}let C=v.target.closest("[data-m]");if(C){id(C.dataset.m);return}let V=v.target.closest("[data-act]");if(!V)return;let $=V.dataset.act;$==="tab"?fn({tab:V.dataset.tab,open:!0}):$==="pos"?fn({pos:D.dock.pos==="bottom"?"right":"bottom"}):$==="big"?fn({big:!D.dock.big}):$==="open"?fn({open:!D.dock.open}):$==="hist-back"?Ba():$==="hist-fwd"?za():$==="play"?si():$==="back"?or(-1):$==="next"&&or(1)}),l.onchange=()=>{Va(l.value),l.blur()},h.onchange=()=>{sd(Number(h.value)),h.blur()},o.addEventListener("pointerdown",v=>{o.setPointerCapture(v.pointerId);let _=D.dock.pos==="right",P=U=>{_?f.w=`${Math.max(300,innerWidth-U.clientX-270)}px`:f.h=`${Math.max(140,Math.min(innerHeight-200,innerHeight-U.clientY))}px`,w(D)};o.addEventListener("pointermove",P),o.addEventListener("pointerup",()=>o.removeEventListener("pointermove",P),{once:!0})});function w(v){let _=document.documentElement.style;_.setProperty("--bar-h",v.dock.big?"60vh":f.h??"clamp(178px, 26vh, 315px)"),_.setProperty("--bar-w",v.dock.big?"62vw":f.w??"440px")}let b=(v,_,[P,U])=>{let C=v.getBoundingClientRect();return P+(_.clientX-C.left)/C.width*(U-P)},M=null;d.addEventListener("pointerdown",v=>{d.setPointerCapture(v.pointerId),M={x:v.clientX,moved:!1}}),d.addEventListener("pointermove",v=>{M&&(Math.abs(v.clientX-M.x)>2&&(M.moved=!0),M.moved&&sn(b(d,v,x)))}),d.addEventListener("pointerup",v=>{if(!M)return;let _=M.moved;if(M=null,_)return;let P=b(d,v,x),U=d.getBoundingClientRect(),C=U.width/(x[1]-x[0]),V=null;for(let $ of Ii())$.t>=x[0]&&$.t<=x[1]&&(!V||Math.abs($.t-P)<Math.abs(V.t-P))&&(V=$);V&&Math.abs(V.t-P)*C<=6?(fe(V.ref),sn(V.t)):sn(P)}),p.addEventListener("click",v=>sn(b(p,v,[0,bt.END])));function O(v){let[_,P]=v.bounds,U=Math.max((P-_)*.1,bt.END/2e3);return[_-U,P+U]}function E(v){let _=bt.END,[P,U]=v.bounds,C=_e[v.focus],V=ri();x=O(v);let[$,z]=x,K=z-$,G=Z=>Z>=$&&Z<=z,lt=bt.SAMPLES.map(Z=>`<rect x="${Z.t}" width="100" y="${14-13*Z.gpuUtil}" height="${13*Z.gpuUtil}" fill="#3fb950" opacity=".35"/>`).join("");p.setAttribute("viewBox",`0 0 ${_} 14`),p.innerHTML=`${lt}<rect x="${P}" width="${Math.max(_/600,U-P)}" y="0" height="14" fill="#ffd36b" opacity=".22"/>
      <rect class="mk" x="${P}" width="${Math.max(_/600,U-P)}" y="0.5" height="13" fill="none" stroke="#ffd36b" stroke-width="1"/>
      <line class="cur" x1="${v.t}" x2="${v.t}" y1="0" y2="14" stroke="#fff" stroke-width="1"/>
      <rect class="fut" x="${v.head}" width="${_-v.head}" y="0" height="14" fill="#0b0f16" opacity=".85"/>`;let nt=Ii().filter(Z=>G(Z.t)),mt=bt.EXEC.concat(bt.TRANSFERS).filter(Z=>Z.t1>=$&&Z.t0<=z),Ot=[...V].map(Z=>bt.byId.get(Z)).filter(Z=>Z&&G(Z.t0)).map(Z=>`<rect x="${Z.t0}" width="${Math.max(K/300,Math.min(z,Z.t1)-Z.t0)}" y="0" height="40" fill="#ff3df0" opacity=".22"/>`).join(""),Wt=bt.byId.get(v.sel);d.setAttribute("viewBox",`${$} 0 ${K} 40`),d.innerHTML=`<rect x="${P}" width="${U-P}" y="0" height="40" fill="#ffd36b" opacity=".08"/>
      <line x1="${P}" x2="${P}" y1="0" y2="40" stroke="#ffd36b" stroke-width="1.5"/><line x1="${U}" x2="${U}" y1="0" y2="40" stroke="#ffd36b" stroke-width="1.5"/>
      ${mt.map(Z=>`<rect x="${Z.t0}" width="${Math.max(K/800,Z.t1-Z.t0)}" y="${gd(Z)}" height="3.5" fill="${Mf[Z.tier??6]}" opacity=".85"><title>${ee(Z.name??Z.what)}</title></rect>`).join("")}
      ${Ot}
      ${nt.map(Z=>`<line x1="${Z.t}" x2="${Z.t}" y1="0" y2="40" stroke="${C}" stroke-width="${nt.length>200?1:2}" opacity=".9"/>`).join("")}
      ${Wt?.t0!=null&&G(Wt.t0)?`<line x1="${Wt.t0}" x2="${Wt.t0}" y1="0" y2="40" stroke="#fff" stroke-width="5" opacity=".35"/>`:""}
      <g class="pe"></g>
      <line class="cur" x1="${v.t}" x2="${v.t}" y1="0" y2="40" stroke="#ffd36b" stroke-width="2"/>`,m={oc:p.querySelector(".cur"),dc:d.querySelector(".cur"),pe:d.querySelector(".pe"),n:nt.length},c.textContent=`grain: ${v.focus} \u203A ${lr()} \xB7 ${nt.length} in view \xB7 ${Ha().length} events in bounds`,c.style.color=C}function R(v){let _=bt.byId.get(v.playEvent);m.pe.innerHTML=_&&_.t1>=x[0]&&_.t0<=x[1]?`<rect class="mk" x="${_.t0}" width="${Math.max((x[1]-x[0])/400,_.t1-_.t0)}" y="${gd(_)-1}" height="5.5" fill="none" stroke="#fff" stroke-width="1.5"/><line x1="${_.t0}" x2="${_.t0}" y1="0" y2="40" stroke="#3fb950" stroke-width="2"/>`:""}function I(v){m.oc.setAttribute("x1",v.t),m.oc.setAttribute("x2",v.t);let _=p.querySelector(".fut");_&&(_.setAttribute("x",v.head),_.setAttribute("width",bt.END-v.head)),m.dc.setAttribute("x1",v.t),m.dc.setAttribute("x2",v.t);let[P,U]=v.bounds,C=bt.byId.get(v.playEvent);u.textContent=`${me(v.t)} / ${me(bt.END)} ms \xB7 bounds ${me(P)}\u2013${me(U)} (${xf(U-P)})${v.playing&&C?` \xB7 at ${C.name??C.what}`:""}`}be((v,_)=>{let P=Uf(v);if(_.dock){for(let C of i.querySelectorAll("[data-tab]")){let V=C.dataset.tab===P.key;C.classList.toggle("on",V),C.setAttribute("aria-selected",String(V))}e(".b-pos").textContent=v.dock.pos==="bottom"?"dock \u2192 right":"dock \u2193 bottom",e(".b-collapse").textContent=v.dock.open?"\u25BE":"\u25B4",e(".b-collapse").title=v.dock.open?"collapse the bar":"expand the bar",w(v)}if(_.playing&&(a.textContent=v.playing?"\u23F8 pause":"\u25B6 play",a.classList.toggle("on",v.playing),a.setAttribute("aria-label",v.playing?"Pause":"Play")),_.nav){let[C,V]=i.querySelectorAll(".b-hist");C.disabled=!v.nav.back,V.disabled=!v.nav.fwd}if(_.pace&&(l.value=v.pace),_.rate&&(h.value=String(v.rate)),(_.session||_.focus||_.tiers||_.bounds||_.sel||_.metric)&&E(v),(_.session||_.focus||_.tiers||_.bounds||_.sel||_.metric||_.playEvent)&&R(v),(_.session||_.t||_.bounds||_.playEvent||_.playing||_.head)&&I(v),_.sel){let C=bt.byId.get(v.sel);r.textContent=C?`selected: ${C.name??C.what}`:""}if(!v.dock.open){g=null;return}let U=[P.key,bt.ACTIVE_RUN,...P.deps(v)];if(!g||U.length!==g.length||U.some((C,V)=>C!==g[V])){let C=g&&g[0]===U[0],V=C?s.scrollTop:0;C||(s.scrollLeft=0),g=U,P.render(s,v),P.tick?.(s,v),s.scrollTop=V}else(_.t||_.sel)&&P.tick?.(s,v)})}rn();var{SAMPLES:Ni,CONTAINERS:kf,LADDERS:Qr}=bt,fr=240,Ui=20,Of=100,Di=kf.find(n=>n.id==="c.server"),ja=n=>Math.max(0,Math.min(Ni.length-1,Math.floor(n/Of))),to=n=>`${n*100<10?(n*100).toFixed(1):(n*100).toFixed(0)} %`,Za="No sample for this metric",Md="No sample for this metric",wd=[{title:"Nsight Systems GPU metrics \xB7 10 kHz",rows:[{label:"SMs active",tier:3,thing:"sm0",lo:0,hi:36,v:n=>Ni[n].smActive,fmt:n=>`${n} of 36 SMs`},{label:"DRAM bandwidth",tier:3,thing:"mc0",lo:0,hi:1,v:n=>Ni[n].dram,fmt:to},{label:"PCIe throughput",tier:2,thing:"pcie",lo:0,hi:1,v:n=>Ni[n].pcie,fmt:to}]},{title:"nvidia-smi query \xB7 100 ms",rows:[{label:"GPU utilization",tier:2,thing:"gpu",lo:0,hi:1,v:n=>Ni[n].gpuUtil,fmt:to},{label:"GPU memory used",tier:2,thing:"vram",lo:0,hi:16,v:n=>Ni[n].vramGiB,fmt:n=>`${n.toFixed(1)} GiB`}]},{title:"NVML \xB7 500 ms",rows:[{label:"SM clock",tier:3,thing:"sm0",missing:Za},{label:"power",tier:2,thing:"gpu",missing:Za},{label:"GPU temperature",tier:2,thing:"gpu",missing:Za}]},{title:"host \xB7 CPU and memory",rows:[{label:"CPU utilization",tier:0,thing:"cpu",lo:0,hi:1,v:n=>Ni[n].cpu,fmt:to},{label:"L3 bandwidth",tier:3,thing:"l3",missing:Md,ev:"no source"},{label:"RAM bandwidth",tier:2,thing:"ram",missing:Md,ev:"no source"}]},{title:"Docker stats \xB7 about 1 s (live only)",sub:Di.service+" container",rows:[{label:"server CPU",tier:0,thing:"c.server",lo:0,hi:Math.max(100,...Di.cpu),v:n=>Di.cpu[n],fmt:n=>`${n.toFixed(0)} %`},{label:"server memory",tier:0,thing:"c.server",lo:0,hi:Di.memLimit,v:n=>Di.mem[n],fmt:n=>`${(n/2**30).toFixed(1)} GiB`},{label:"server GPU utilization",tier:2,thing:"gpu",lo:0,hi:100,v:n=>Di.gpu.util[n],fmt:n=>`${n.toFixed(0)} %`},{label:"server VRAM held",tier:2,thing:"vram",lo:0,hi:16,v:n=>Di.gpu.vramGiB[n],fmt:n=>`${n.toFixed(1)} GiB`}]}],pr=wd.flatMap(n=>n.rows.map(t=>Object.assign(t,{group:n}))),Ff=`
#hw { padding:8px 10px; }
#hw h2 { font-size:13px; color:var(--text); margin:0 0 2px; }
#hw .hint { color:var(--dim); font-size:11px; margin:0 0 6px; }
#hw h3 { font-size:11px; font-weight:600; color:#a9bddb; margin:10px 0 4px; }
#hw h3 small { font-weight:normal; color:var(--dim); }
.hwrow { display:grid; grid-template-columns:minmax(0,1fr) auto; grid-template-areas:"nm val" "spark spark" "ev ev" "why why";
  column-gap:6px; padding:3px 4px 5px; border-bottom:1px solid var(--line); cursor:pointer; border-left:2px solid transparent; }
.hwrow:hover { background:#1f232c; }
.hwrow .nm { grid-area:nm; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hwrow .val { grid-area:val; font-size:12px; color:#ffd36b; font-variant-numeric:tabular-nums; }
.hwrow .sp { grid-area:spark; position:relative; height:${Ui}px; margin-top:2px; }
.hwrow canvas { width:100%; height:${Ui}px; display:block; }
.hwrow .cur { position:absolute; top:0; left:0; width:1px; height:100%; background:#ffd36b; will-change:transform; }
.hwrow .ev { grid-area:ev; font-size:10px; color:var(--dim); }
.hwrow .why { grid-area:why; font-size:10px; color:#c9a26b; }
.hwrow.stale .nm, .hwrow.stale .val { color:var(--dim); }
.hwrow.stale canvas { opacity:0.5; } .hwrow.stale .cur { display:none; }
.hwrow.tier { border-left-color:var(--hw); background:rgba(245,166,35,0.07); }
.hwrow.sel { outline:1px solid var(--hw); outline-offset:-1px; }
`;function Sd(n){document.getElementById("hwside-css")||document.head.insertAdjacentHTML("beforeend",`<style id="hwside-css">${Ff}</style>`),n.innerHTML='<h2>Hardware</h2><p class="hint">At the cursor \xB7 sparkline over the window</p><p class="hint win"></p>';let t=n.querySelector(".win");for(let i of wd){let s=document.createElement("section");s.innerHTML=`<h3>${i.title}${i.sub?` <small>\xB7 ${i.sub}</small>`:""}</h3>`;for(let r of i.rows){let o=document.createElement("div");o.className="hwrow"+(r.missing?" stale":""),o.setAttribute("role","button"),o.tabIndex=0,o.title=`${r.label} \xB7 tier: ${Qr.hardware[r.tier]}`,o.innerHTML=`<span class="nm"></span><span class="val"></span><div class="sp"><canvas aria-hidden="true"></canvas><div class="cur"></div></div>
        <span class="ev"></span><span class="why"></span>`,o.querySelector(".nm").textContent=r.label,o.querySelector(".ev").textContent=r.missing?`${r.ev??i.title} \xB7 ${Qr.hardware[r.tier]}`:`scratch \xB7 100 \xB5s \xB7 ${Qr.hardware[r.tier]}`,o.querySelector(".why").textContent=r.missing??"",r.missing&&(o.querySelector(".val").textContent="\u2013"),o.addEventListener("click",()=>{Ce("hardware",r.tier),fe(r.thing)});let a=o.querySelector("canvas");a.width=fr*devicePixelRatio,a.height=Ui*devicePixelRatio,Object.assign(r,{row:o,val:o.querySelector(".val"),cur:o.querySelector(".cur"),sp:o.querySelector(".sp"),g:a.getContext("2d")}),s.append(o)}n.append(s)}let e=-1;return be((i,s)=>{let[r,o]=i.bounds;if(s.session&&(e=-1),(s.session||s.bounds)&&(t.textContent=`window: ${(r/1e3).toFixed(2)} to ${(o/1e3).toFixed(2)} ms (${Qr.execution[i.tiers.execution]})`,pr.forEach(a=>Bf(a,r,o))),(s.focus||s.tiers)&&pr.forEach(a=>a.row.classList.toggle("tier",i.focus==="hardware"&&a.tier===i.tiers.hardware)),s.sel&&pr.forEach(a=>a.row.classList.toggle("sel",a.thing===i.sel)),s.session||s.t||s.bounds){let a=Math.max(0,Math.min(1,(i.t-r)/(o-r||1)));for(let h of pr)h.cur.style.transform=`translateX(${a*(h.sp.clientWidth-1)}px)`;let l=ja(i.t);if(l!==e){e=l;for(let h of pr)h.missing||(h.val.textContent=h.fmt(h.v(l)))}}})}function Bf(n,t,e){let i=n.g,s=devicePixelRatio,r=a=>Ui-(a-n.lo)/(n.hi-n.lo)*(Ui-2)-1;if(i.setTransform(s,0,0,s,0,0),i.clearRect(0,0,fr,Ui),i.fillStyle="#262a32",i.fillRect(0,0,fr,Ui),n.missing)return;i.fillStyle="#7fb0ff";let o=(e-t)/fr;for(let a=0;a<fr;a++){let l=ja(t+a*o),h=Math.max(l,ja(t+(a+1)*o-1e-6)),c=1/0,u=-1/0;for(let g=l;g<=h;g++){let x=n.v(g);x<c&&(c=x),x>u&&(u=x)}let p=r(u),d=r(c);i.fillRect(a,p,1,Math.max(1,d-p))}}rn();so();var mb={async rep(n){return(await Promise.resolve().then(()=>(kd(),Ud))).mount(n)},async stacked(n){n.innerHTML=`<div class="w" style="position:absolute;inset:0"></div>
      <div class="lens" style="position:absolute;left:12px;bottom:12px;width:min(520px,45%);height:min(360px,55%);
        background:var(--panel);border:1px solid var(--arch);border-radius:6px;overflow:hidden;display:flex;flex-direction:column">
        <div style="display:flex;justify-content:space-between;padding:4px 8px;border-bottom:1px solid var(--line);color:var(--arch)">
          <b>architecture lens</b><button class="tog" style="background:none;border:0;color:var(--dim);cursor:pointer">collapse</button></div>
        <div class="a" style="flex:1;min-height:0;overflow:auto"></div></div>`;let{mount:t}=await Promise.resolve().then(()=>(Dp(),Lp)),e=t(n.querySelector(".w"));n.querySelector(".lens").classList.add("ccv-float");let i=n.querySelector(".lens"),s=n.querySelector(".a"),r=fs(s,{size:"lens"});return n.querySelector(".tog").onclick=o=>{let a=s.hidden=!s.hidden;i.style.height=a?"auto":"min(360px,55%)",o.target.textContent=a?"expand":"collapse"},n.clientWidth<820&&n.querySelector(".tog").click(),()=>{e?.(),r?.()}},async spine(n){return(await Promise.resolve().then(()=>(Wp(),Gp))).mount(n)},async architecture(n){return(await Promise.resolve().then(()=>(jp(),Zp))).mount(n)}};function Kp(n){let t=null,e=null,i=null;be(async(s,r)=>{if(s.world===t&&e===bt.ACTIVE_RUN)return;e=bt.ACTIVE_RUN,t=s.world,i?.(),i=null,n.replaceChildren();let o=document.createElement("div");o.style.cssText="position:absolute;inset:0",n.append(o);let a=await mb[s.world](o);t===s.world?i=a:a?.()})}var Ri=n=>document.getElementById(n),Jp=window.matchMedia("(max-width: 850px)"),Ch=Ri("quick-play"),gb=Ri("hint"),xb={spine:"Select a band to inspect it. Scroll to zoom. Drag to pan.",stacked:"Drag to rotate the board. Scroll to zoom. Select a component to inspect it.",rep:"Choose a key moment to find it in the replay.",architecture:"Select a component to see what ran there."};md(Ri("chrome"));bd(Ri("bar"));Sd(Ri("hw"));Kp(Ri("stage"));be((n,t)=>{t.dock&&(Jp.matches&&n.dock.pos!=="bottom"&&fn({pos:"bottom"}),document.body.className=`dock-${n.dock.pos}${n.dock.open?"":" dock-closed"}`),t.world&&(document.body.dataset.view=n.world,gb.textContent=xb[n.world]),t.playing&&(Ch.textContent=n.playing?"Pause":"Play",Ch.setAttribute("aria-pressed",String(n.playing))),t.session&&(Ri("sample-name").textContent=bt.ACTIVE_RUN==="queued"?"Queued":"Baseline")});Jp.addEventListener("change",n=>{n.matches&&fn({pos:"bottom"})});Ch.addEventListener("click",()=>{D.world==="rep"&&Pn("spine"),si()});Ri("rewind").addEventListener("click",()=>{D.playing&&si(),Ce("execution",0),sn(0),fe(bt.EXEC[0].id),D.world==="rep"&&Pn("spine")});document.addEventListener("keydown",n=>{(n.key==="Enter"||n.key===" ")&&n.target.matches('[role="button"][tabindex="0"]')&&(n.preventDefault(),n.target.click())});window.__cc=D;})();
