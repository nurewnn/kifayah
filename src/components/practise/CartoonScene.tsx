import { useState } from 'react';
import styles from './scene.module.css';

const lines: Record<string,[string,string]> = {
 'a1-right':['Who should I call first?','Siapa perlu saya hubungi dahulu?'],
 'a2-right':['I have the documents.','Dokumen sudah saya bawa.'],
 'a3-right':['Where do I register?','Di mana saya perlu mendaftar?'],
 'b1-right':['Let’s ask the hospital team.','Mari kita tanya petugas hospital.'],
 'b2-right':['We can pray together.','Kita boleh berdoa bersama.'],
 'c1-right':['Who will help us next?','Siapa akan membantu kami?'],
 'c2-right':['Please guide our family.','Tolong bimbing keluarga kami.'],
 m1:['Let’s close the curtain.','Mari kita tutup tirai.'],
 m2:['I’ll prepare the gloves.','Saya akan sediakan sarung tangan.'],
 m3:['Gently, with care.','Perlahan-lahan, dengan cermat.'],
 m4:['Start on the right.','Mulakan dari sebelah kanan.'],
 m5:['The clean towel is ready.','Tuala bersih sudah tersedia.'],
};
export default function CartoonScene({id,ms}:{id:string;ms:boolean}){
 const [playing,setPlaying]=useState(false);
 const washing=id.startsWith('m'),hospital=id.startsWith('b'),home=id.startsWith('a1'),phone=home,document=id.startsWith('a')&&!home;
 const prayer=id==='b2-right';
 const indoor=hospital||washing;
 const dialogue=lines[id]?.[Number(ms)];
 return <figure className={styles.frame} aria-label={dialogue} data-playing={playing}>
 <svg viewBox="0 0 480 245" aria-hidden="true" className={styles.scene}>
 <rect width="480" height="245" fill="#253f35"/>
 <circle cx="402" cy="43" r="25" fill="#788c75"/>
 {[10,51,98,158,208,258,332,395,440].map((x,i)=><rect key={x} x={x} y={94-i%3*17} width="39" height="107" rx="3" fill="#355244"/>)}
  {indoor ? <g>
 <rect width="480" height="197" fill={prayer?'#697d70':'#78968e'}/>
 <path d="M0 195H480V245H0z" fill="#425e52"/>
 {prayer ? <g><path d="M315 172v-81q37-53 74 0v81z" fill="#354f44"/><path d="M339 163v-68q14-22 28 0v68" fill="none" stroke="#a5bd9f" strokeWidth="3"/><path d="m176 183 133 0 37 42H133z" fill="#ba876b"/><path d="M164 214h159" stroke="#e9c6a0" strokeWidth="4"/></g> :
 <g><rect x="305" y="71" width="122" height="66" rx="5" fill="#b0d1c7"/><path d="M366 71v66m-61-33h122" stroke="#56766d" strokeWidth="4"/>
 {hospital&&<g><rect x="299" y="157" width="125" height="24" rx="5" fill="#e4efe4"/><path d="M303 180v24m115-24v24" stroke="#c4dbce" strokeWidth="6"/><path d="M392 146h28v11h-28z" fill="#ccdcd2"/><rect x="252" y="105" width="42" height="30" rx="5" fill="#344e44"/><path d="M257 120h8l4-8 5 16 4-8h11" stroke="#cff39e" fill="none" strokeWidth="2"/></g>}</g>}
 </g> : home?<g fill="#476354"><path d="M0 145 65 95l66 50v60H0z"/><rect x="35" y="152" width="24" height="25" fill="#b7c797"/></g>:
 <g><rect x="286" y="106" width="180" height="99" rx="4" fill="#476559"/><rect x="305" y="130" width="41" height="65" fill="#344e44"/><path d="M357 132h84v24h-84z" fill="#8da895"/>{hospital&&<path d="M373 110h7v5h5v7h-5v5h-7v-5h-5v-7h5z" fill="#e1efd9"/>}</g>}
 {!indoor&&<path d="M0 199Q170 181 480 196V245H0" fill="#192e26"/>}
 <ellipse cx="125" cy="222" rx="50" ry="6" fill="#12251f"/>
  {prayer ? <g className={styles.prayer}>
 <path d="M215 173q27-13 47 3l32 25q5 9-6 11h-58q-17-5-15-39" fill="#bdce8d"/>
 <path d="M231 183q14 22 42 25" fill="none" stroke="#efbe96" strokeWidth="10" strokeLinecap="round"/>
 <circle cx="276" cy="184" r="16" fill="#e9b28a"/><path d="M261 182q0-17 14-17 11 0 17 12z" fill="#91ad88"/>
 </g> : <g className={styles.actor} data-action={id} strokeLinecap="round"  strokeLinejoin="round">
 <path d="m103 170-5 44m28-44 11 44" stroke="#a5b592" strokeWidth="15"/><path d="M90 217h14m28 0h15" stroke="#efe9cc" strokeWidth="9"/>
 <g className={styles.person}><path d="M93 125q12-11 26-8 14 4 17 19l4 44H87z" fill="#c9db80"/>
 <path d="M112 123v-12" stroke="#d69972" strokeWidth="11"/>
 <path d="M89 88q1-28 25-27 25 1 25 26v9l6 4-8 3q-1 17-17 17-25 0-31-32" fill="#e9b28a"/>
 <path d="M86 89q-1-32 24-33 25-1 30 26l-41 2-3 14z" fill="#8ca985"/><path d="m94 81 45-2" stroke="#c9d9a7" strokeWidth="5"/>
 <circle cx="132" cy="91" r="2.5" fill="#24392e"/><path d="M127 105q4 2 8-1" stroke="#965f48" fill="none" strokeWidth="2"/>
 <g className={styles.arm}><path d="m120 134 20 20 24-13" fill="none" stroke="#edba94" strokeWidth="10"/><path d="m120 134 10 10" stroke="#b3ca71" strokeWidth="15"/>
 {phone?<g><rect x="159" y="115" width="15" height="25" rx="3" fill="#b8c7a8"/><rect x="161" y="118" width="11" height="17" rx="2" fill="#233d32"/></g>:document?<path d="m156 141-4-31 24-3 4 31z" fill="#eee8cb"/>:null}</g></g></g>}
  {id==='a3-right'&&<g className={styles.calendar}><rect x="292" y="94" width="140" height="94" rx="8" fill="#f0f4de"/><path d="M292 102a8 8 0 0 1 8-8h124a8 8 0 0 1 8 8v14H292z" fill="#b5cd80"/>{Array.from({length:7},(_,i)=><g key={i}><text x={309+(i%4)*32} y={137+Math.floor(i/4)*30} textAnchor="middle" fill="#263e32" fontSize="15" fontWeight="bold">{i+1}</text>{i===6&&<circle cx={309+(i%4)*32} cy={132+Math.floor(i/4)*30} r="12" fill="none" stroke="#d07961" strokeWidth="3"/>}</g>)}</g>}
 {id==='a1-right'&&<g className={styles.signal} fill="none" stroke="#cce19b" strokeWidth="3"><path d="M178 110q10 8 0 16"/><path d="M184 103q18 15 0 30"/></g>}
 {id==='b2-right'&&<g className={styles.prop}><circle cx="345" cy="150" r="17" fill="#e2b18c"/><path d="M325 194q2-30 20-30t20 30" fill="#c6d8a8"/></g>}
 {id==='c1-right'&&<g className={styles.signal}><rect x="308" y="156" width="105" height="37" rx="7" fill="#b4c9b9"/><circle cx="330" cy="196" r="10" fill="#182c25"/><circle cx="394" cy="196" r="10" fill="#182c25"/><path d="M351 161v13m-7-7h14" stroke="#d07867" strokeWidth="4"/></g>}
 {id==='c2-right'&&<g className={styles.prop}><path d="M317 181h58l-8 18h-42z" fill="#cbb696"/><ellipse cx="346" cy="181" rx="29" ry="5" fill="#e7d4aa"/><circle cx="338" cy="174" r="3" fill="#ddc78e"/><circle cx="355" cy="171" r="2" fill="#ddc78e"/></g>}
 {washing&&<g><path d="M196 173h122v8H196zm8 8h7v30h-7zm99 0h7v30h-7z" fill="#ab9175"/>
 {id==='m1'?<path className={styles.prop} d="M240 114h62v58h-62z M240 108h65v5h-65z" fill="#8aa599"/>:id==='m5'?<path className={styles.prop} d="M222 157h64v7h-64zm6 8h64v7h-64z" fill="#e8e6d3"/>:id==='m2'?<path className={styles.prop} d="m238 169-8-15q-1-5 3-3l6 5-4-17q0-4 3-2l5 14-2-15q1-4 4-1l3 15 1-12q2-3 4 0l1 13 3-7q3-2 4 1l-6 23z" fill="#a7c9bc"/>:<g><path d="M215 153h79q-4 20-20 20h-43q-13-4-16-20" fill="#9ec1af"/><ellipse cx="254" cy="153" rx="39" ry="4" fill="#c5e8df"/><path className={styles.drop} d="M252 126q-10 12-2 15 10 1 2-15" fill="#a4ded5"/></g>}</g>}
 </svg><figcaption className={styles.bubble}>{dialogue}</figcaption>
 <button type="button" className={styles.control} onClick={()=>setPlaying(v=>!v)} aria-pressed={playing}>{playing ? (ms?'Jeda simulasi':'Pause simulation') : (ms?'Mainkan simulasi':'Play simulation')}</button>
 </figure>
}
