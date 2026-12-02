// Exercise routing against every published record and registered source file.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const stage=process.argv[2],index=JSON.parse(fs.readFileSync('docs/registry/index.json'));
const files=JSON.parse(fs.readFileSync(stage+'/registry/files.json'));
const ctx={window:{},document:{getElementById:()=>({})},URL,URLSearchParams,console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('docs/data.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('docs/app.js','utf8').replace(/boot\(\);\s*$/,''),ctx);
ctx.idx=index;ctx.manifest=files;vm.runInContext('registry=idx;files=manifest;',ctx);
const link=(url,base)=>{ctx.href=url;ctx.base=base;return vm.runInContext('resolveLink(href,base)',ctx)};
for(const r of index.records){
 assert.equal(link(`source-edition/dossiers/${r.dossier}.md#${r.item_id.toLowerCase()}`,'README.md'),'#record/'+r.item_id);
 for(const s of r.sources){assert(files['source-edition/'+s.path],s.path);assert(fs.existsSync(stage+'/'+files['source-edition/'+s.path].url),s.path);}
}
assert.equal(link('TRANSCRIPT.md#P064','source-edition/supplements/malmo/README.md'),'#file/source-edition/supplements/malmo/TRANSCRIPT.md?at=P064');
assert.equal(link('javascript:alert(1)','README.md'),null);
assert.equal(link('source-edition/DOSSIERS.md','README.md'),'#register');
assert.equal(link('dossiers/A17.md','source-edition/README.md'),'#dossier/A17');
for(const [p,f] of Object.entries(files))if(f.view)assert(fs.existsSync(stage+'/'+f.view),p);
const home=JSON.parse(fs.readFileSync(stage+'/'+files['README.md'].view)).html;
assert(!home.includes('pages-front.png'));assert(home.includes('Give the record identifier'));
const malmo=JSON.parse(fs.readFileSync(stage+'/'+files['source-edition/supplements/malmo/TRANSCRIPT.md'].view)).html;assert(malmo.includes('id="P064"'));
console.log('Verified 3,056 record routes, all registered source-file routes, README, passage anchors and unsafe-link rejection.');
for(const [path,expected] of [
 ['source-edition/supplements/malmo/README.md','#file/source-edition/supplements/README.md'],
 ['source-edition/supplements/README.md','#file/source-edition/README.md'],
 ['source-edition/README.md','#home'],
 ['source-edition/facsimiles/A17-D03.pdf','#record/A17-D03']]){ctx.path=path;assert.equal(vm.runInContext('fileParent(path)',ctx),expected);}
assert.equal(link('ARTICLE-INDEX.md#03-capacity-control','source-edition/README.md'),'#file/source-edition/ARTICLE-INDEX.md?at=03-capacity-control');
for(const d of index.dossiers){const group=index.records.filter(r=>r.dossier===d.id);ctx.first=group[0];ctx.last=group.at(-1);assert.equal(vm.runInContext('recordNeighbours(first).previous',ctx),undefined);assert.equal(vm.runInContext('recordNeighbours(last).next',ctx),undefined);}
console.log('Verified parent chain, owning-record return, concordance fragment and all 32 dossier boundaries.');
assert.equal(vm.runInContext("languageHref(true,'#file/source-edition/supplements/malmo/TRANSCRIPT.md?at=P064')",ctx),'#file/source-edition/supplements/malmo/TRANSCRIPT.md?at=P064&lang=en');
assert.equal(vm.runInContext("languageHref(false,'#record/A17-D03?lang=en')",ctx),'#record/A17-D03?lang=original');
for(const [path,f] of Object.entries(files))if(f.en_view){assert(fs.existsSync(stage+'/'+f.en_view),path);assert.equal(f.kind,'text');}
console.log('Verified language routes preserve passage locators and original access.');
assert(!Object.keys(files).some(p=>!p.includes('/')&&p.endsWith('.docx')));
assert(!vm.runInContext('data.articleUrl || data.abstract',ctx));
assert(vm.runInContext('data.publicationNote.includes("not distributed")',ctx));
assert(vm.runInContext('data.functions[3].title.includes("Power") && data.functions[3].dossiers.includes("A03") && data.functions[3].dossiers.includes("A18") && !data.functions[2].dossiers.includes("A03")',ctx));
assert(vm.runInContext('concordanceLink("INT-2026-10-15-MALMO#P064").includes("TRANSCRIPT.md?at=P064")',ctx));
const concordance=JSON.parse(fs.readFileSync(stage+'/'+files['source-edition/ARTICLE-INDEX.md'].view)).html;
for(const anchor of ['03-capacity-control','03-capacity-power','05-assurance-blowback','05-discussion-blowback','case-and-conceptual-framework'])assert(concordance.includes('id="'+anchor+'"'));
vm.runInContext('renderArticle()',ctx);assert(!vm.runInContext('content.innerHTML',ctx).includes('.docx'));
console.log('Verified thematic concordance, stable anchors, supplement routes and no manuscript download.');
assert(vm.runInContext('data.functions[5].title==="05. Assurance: Blowback"',ctx));
assert(!vm.runInContext('data.concordance.some(c=>c.heading==="Author’s Discussion" && c.passages.some(p=>p.items.includes("INT-2026-10-15-MALMO#P064")))',ctx));
assert(index.references.some(r=>r.section==="05. Assurance: Blowback"&&r.paragraph==="P068"&&r.item_id==="A10-S01"));
assert(!index.references.some(r=>r.section==="Author’s Discussion"&&r.item_id==="A09-S01"));
assert(!index.references.some(r=>r.section==="05. Discussion: Blowback"));
assert(concordance.includes('id="discussion"'));
console.log('Verified separate Assurance and Discussion sections and remapped manuscript locators.');

assert(vm.runInContext('data.concordance.some(c=>c.heading==="Research Design: Institutional Fictions and Archive Assembly" && c.passages.some(p=>p.paragraph==="P016"))',ctx));
assert(index.references.some(r=>r.paragraph==="P033"&&r.item_id==="A10-S01"));
assert(index.references.some(r=>r.paragraph==="P034"&&r.item_id==="A07-D01"));
assert(index.references.some(r=>r.paragraph==="P034"&&r.item_id==="A10-S01"));
assert(!index.references.some(r=>r.paragraph==="P033"&&r.item_id==="A09-D14"));
assert(vm.runInContext('data.concordance.some(c=>c.heading==="03. Capacity Agent: Power" && c.passages.some(p=>p.paragraph==="P054" && p.items.includes("A24-S10") && p.items.includes("A27")))',ctx));
console.log('Verified the final chapter headings, split membership passages and consolidated International passage.');

// Final proofreading: deletion of the unlinked penultimate Assurance paragraph.
assert(vm.runInContext("data.concordance.some(c=>c.heading===\"05. Assurance: Blowback\" && c.passages.some(p=>p.paragraph===\"P071\" && p.topic===\"Public contestation procedure\"))",ctx));
assert(index.references.some(r=>r.section==="Author’s Discussion"&&r.paragraph==="P074"&&r.item_id==="A07-D01"));
assert(!index.references.some(r=>r.section==="Author’s Discussion"&&r.paragraph==="P075"));
assert(vm.runInContext("data.concordance.some(c=>c.heading===\"Conclusion\" && c.passages.some(p=>p.paragraph===\"P077\" && p.topic===\"Synthesis of the empirical findings\") && c.passages.some(p=>p.paragraph===\"P078\" && p.topic===\"Limitations and future research\"))",ctx));
console.log('Verified final Assurance deletion and downstream passage locators.');

// Final authorial revision: early locator remap, split non-voter passage and summit sequence.
assert(index.references.some(r=>r.paragraph==="P035"&&r.item_id==="A14-D01"));
assert(index.references.some(r=>r.paragraph==="P036"&&r.item_id==="A07-D01"));
assert(vm.runInContext("data.concordance.some(c=>c.heading===\"01. Participation Agent: Conscription\" && c.passages.some(p=>p.paragraph===\"P036\" && p.items.includes(\"INT-2026-10-15-MALMO\")))",ctx));
for(const id of ["A28-S83","A28-D40","A28-D32","A28-S145"])assert(index.references.some(r=>r.paragraph==="P009"&&r.item_id===id));
assert(index.references.some(r=>r.paragraph==="P013"&&r.item_id==="A07-D01"));
console.log('Verified revised case, summit sequence and split non-voter passages.');
