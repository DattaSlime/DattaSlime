import {mkdir, writeFile} from 'node:fs/promises';
function render(data, end) {
  const days=90, start=new Date(end+"T00:00:00Z");start.setUTCDate(start.getUTCDate()-days+1);
  const counts=Array(days).fill(0);
  for(const dates of Object.values(data)) for(const d of dates){const i=Math.floor((Date.parse(d.slice(0,10)+"T00:00:00Z")-start.getTime())/86400000);if(i>=0&&i<days)counts[i]++}
  const total=counts.reduce((a,b)=>a+b,0),active=counts.filter(n=>n>0).length;
  const base=(w,h,title,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${title}</title><defs><linearGradient id="accent"><stop stop-color="#38bdf8"/><stop offset="1" stop-color="#818cf8"/></linearGradient></defs><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="14" fill="#0d1117" stroke="#30363d"/><rect x="18" y="16" width="4" height="18" rx="2" fill="url(#accent)"/><g font-family="Arial, Helvetica, sans-serif"><text x="32" y="30" fill="#e6edf3" font-size="17" font-weight="700">${title}</text>${body}</g></svg>`;
  const summary=base(440,190,"Project activity",`<text x="24" y="55" fill="#8b949e" font-size="12">Featured repositories · last 90 days (UTC)</text>${[[24,Object.keys(data).length,"Projects"],[158,total,"Commits"],[294,active,"Active days"]].map(([x,n,l])=>`<text x="${x}" y="111" fill="#7dd3fc" font-size="37" font-weight="700">${n}</text><text x="${x}" y="134" fill="#c9d1d9" font-size="12">${l}</text>`).join("")}<path d="M24 149H416" stroke="#30363d"/><text x="24" y="172" fill="#8b949e" font-size="11">Snapshot: ${end} · Public project history</text>`);
  const stacks=[["JavaScript",2,"#f1e05a"],["TypeScript",1,"#3178c6"],["HTML",1,"#e34c26"],["Python",1,"#8ab4f8"]];
  const stack=base(440,190,"Core project languages",`<text x="24" y="55" fill="#8b949e" font-size="12">Primary technologies across 5 featured projects</text>${stacks.map(([n,c,col],i)=>`<rect x="${24+stacks.slice(0,i).reduce((s,x)=>s+x[1],0)*78.4}" y="71" width="${c*78.4}" height="12" fill="${col}" rx="2"/><circle cx="${24+(i%2)*207}" cy="${109+Math.floor(i/2)*27}" r="5" fill="${col}"/><text x="${36+(i%2)*207}" y="${113+Math.floor(i/2)*27}" fill="#c9d1d9" font-size="13">${n} · ${c} ${c===1?"project":"projects"}</text>`).join("")}<text x="24" y="172" fill="#8b949e" font-size="11">Project mix, not repository code-byte percentages</text>`);
  const weeks=Array.from({length:Math.ceil(days/7)},(_,i)=>counts.slice(i*7,i*7+7).reduce((a,b)=>a+b,0)),max=Math.max(1,...weeks);
  const graph=base(900,230,"Commit activity · last 90 days",`<text x="24" y="55" fill="#8b949e" font-size="12">Weekly commits in the five featured public repositories · UTC</text>${[0,.5,1].map(f=>`<path d="M48 ${167-f*92}H876" stroke="#30363d" stroke-dasharray="4 5"/>`).join("")}${weeks.map((n,i)=>{const h=n/max*92,x=57+i*63;return `<rect x="${x}" y="${167-Math.max(2,h)}" width="41" height="${Math.max(2,h)}" rx="4" fill="${n?"url(#accent)":"#30363d"}"><title>${n} commits</title></rect>${n?`<text x="${x+20.5}" y="${160-h}" fill="#e6edf3" font-size="12" text-anchor="middle">${n}</text>`:""}`}).join("")}${[0,4,8,12].map(i=>{const d=new Date(start.getTime()+i*7*86400000);return `<text x="${77.5+i*63}" y="187" fill="#8b949e" font-size="11" text-anchor="middle">${d.toISOString().slice(5,10)}</text>`}).join("")}<text x="24" y="214" fill="#8b949e" font-size="11">Through ${end} · ${total} commits · excludes profile maintenance</text>`);
  return {"project-stats.svg":summary,"project-languages.svg":stack,"project-activity.svg":graph};
}
const repos = ["isp-frontend","isp-backend","dashboard-citas-medicas","BrasaExpress","Naturgy-Academy"];
const today = new Date().toISOString().slice(0,10);
const since = new Date(today+'T00:00:00Z'); since.setUTCDate(since.getUTCDate()-89);
const data = {};
for (const repo of repos) {
  const dates = [];
  for(let page=1;;page++) {
    const url = new URL('https://api.github.com/repos/DattaSlime/'+repo+'/commits');
    url.search = new URLSearchParams({since:since.toISOString(),per_page:'100',page:String(page)});
    const res = await fetch(url,{headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(process.env.GH_TOKEN?{Authorization:'Bearer '+process.env.GH_TOKEN}:{})}});
    if(!res.ok) throw new Error(repo+': '+res.status);
    const list = await res.json();
    dates.push(...list.map(c=>c.commit.committer.date));
    if(list.length<100) break;
  }
  data[repo]=dates;
}
await mkdir('assets',{recursive:true});
for(const [name,svg] of Object.entries(render(data,today))) await writeFile('assets/'+name,svg+'\n');
