import { useState } from 'react';
import CartoonScene from './CartoonScene';
import KitWorkbench from './KitWorkbench';

type LessonStep = {id:string; timeLabel:string; source:string; sourceRef:string; choices:{isCorrect:boolean; label:string; guidance:string; id:string}[]};
type Props = {
 ms:boolean; scenarios:{id:string; title:string; setting:string; steps:LessonStep[]}[];
 items:{id:string; name:string; purpose:string}[]; washing:{id:string; title:string; detail:string}[];
 onQuiz:()=>void; review:(id:string)=>React.ReactNode;
};
export default function LearningModule({ms,scenarios,items,washing,onQuiz,review}:Props) {
 const [page,setPage]=useState(0);
 const t=(en:string,my:string)=>ms?my:en;
 const stages=scenarios.flatMap((s)=>s.steps.map(step=>{
   const choice=step.choices.find(c=>c.isCorrect)!;
   return {group:s.title,title:step.timeLabel,detail:choice.label,note:choice.guidance,source:step.source+' · '+step.sourceRef,context:s.setting,id:choice.id,kit:false};
 }));
 const pages=[...stages,{group:t('Preparation kit','Kelengkapan persediaan'),title:t('Inspect the kit','Lihat kelengkapan'),detail:'',note:'',source:'',context:'',id:'kit',kit:true},

 ...washing.map((m)=>({group:t('Ritual washing','Memandikan jenazah'),title:m.title,detail:m.detail,note:'',source:'',context:'',id:m.id,kit:false}))];
 const current=pages[page];

 const [furthest,setFurthest]=useState(0);
 function navigate(n:number){setPage(n);setFurthest(v=>Math.max(v,n));}
 return <section className="rounded-2xl border border-stoneLine bg-linen p-4 space-y-4">
 <header><p className="text-xs font-mono text-sage">{t('Guided module','Modul berpandu')} · {page+1}/{pages.length}</p>
 <h2 className="font-serif text-2xl">{current.group}</h2></header>
 <progress aria-label={t('Lesson progress','Kemajuan modul')} className="w-full accent-sage" value={page+1} max={pages.length}/>
 <select className="w-full rounded-lg border p-2" aria-label={t('Lesson outline','Kandungan modul')} value={page} onChange={e=>navigate(Number(e.target.value))}>{pages.map((p,i)=><option key={p.id} value={i} disabled={i>furthest}>{i+1}. {p.group} · {p.title}</option>)}</select>
 {current.kit ? <KitWorkbench items={items} ms={ms}/> :
 <CartoonScene key={page} id={current.id} ms={ms}/>}
 {!current.kit && <article aria-live="polite" className="space-y-2"><h3 className="font-serif text-xl">{current.title}</h3>{current.context&&<p className="text-sm text-olive">{current.context}</p>}<p>{current.detail}</p>{current.note&&<p className="text-sm">{current.note}</p>}{current.source&&<small>{current.source}</small>}{review(current.id)}</article>}
 <nav className="flex justify-between gap-2"><button className="p-3 disabled:opacity-40" disabled={!page} onClick={()=>navigate(page-1)}>{t('Back','Kembali')}</button><button className="rounded-xl bg-sage text-linen px-4 py-3" onClick={()=>page+1===pages.length?onQuiz():navigate(page+1)}>{page+1===pages.length?t('Start quiz','Mulakan kuiz'):t('Continue','Teruskan')}</button></nav>
 </section>
}

