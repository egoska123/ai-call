import {B,Link,Ref,Switch,useTab,useState,Panel,Empty,Info,Select} from '@/components/shared/common'
import {Grid,type Cols} from '@/components/shared/Grid'
import {Field,Avatar,Secondary} from '@/features/fields'
import {useDB,change} from '@/stores/useDB'
import {uid,date,get,fmt,duration,transcript,outcomes,type Row,type DB} from '@/entities/model'
import type {ResultRecord,SchemaField,Values,CampaignConfig} from '@/entities/voice'
import {config,version} from '@/services/engine'
import {parseValue,invalid} from '@/services/rules'
import {useParams,useSearchParams} from 'react-router-dom'
import {useEffect} from 'react'
import {useCampaign} from './Phone'
export {Telephony} from './Phone'
const contact=(d:DB,id:string)=>get(d.contacts,id)
const link=(id:string)=>'/calls/'+id
function schema(d:DB,r:ResultRecord){return version(d,get(d.calls,r.call).version)?.config||config(d,get(d.campaigns,r.campaign))}
function RecordDetails({r,editable=false}:{r:ResultRecord,editable?:boolean}){
 const d=useDB(s=>s.d),c=schema(d,r),[copy,put]=useState(()=>structuredClone(r)),[error,fail]=useState('')
 function fields(fs:SchemaField[],values:Values,item=''){
 return <div className="v-fields">{fs.map(f=>{
 const value=values[f.id],source=r.sources[item+f.id]
 return <div className="stack" key={f.id}>{editable?<Field label={f.name+(f.unit?' · '+f.unit:'')} type={f.type==='number'?'number':f.type==='datetime'?'datetime-local':'text'} options={f.type==='enum'?f.options?.split(',').map(s=>s.trim()):f.type==='boolean'?['true','false']:undefined} value={String(value??'')} on={v=>{values[f.id]=parseValue(f,v);put({...copy})}}/>:<><small>{f.name}</small><b>{value==null?'Неизвестно':String(value)+' '+(f.unit||'')}</b></>}
 {source?<Link className="ref" to={link(r.call)+'#source-'+source.source}>«{source.quote}» ↗</Link>:value!=null&&<small>Нет источника</small>}</div>
 })}</div>
 }
 return <div className="stack">{fields(c.schema.fields,copy.values)}
 {c.schema.groups.map(g=><div key={g.id} className="stack"><h3>{g.name}</h3>{copy.items.filter(i=>i.group===g.id).map((i,j)=><article key={i.item_id}><small>Строка {j+1}</small>{fields(g.fields,i.values,i.item_id)}</article>)}</div>)}
 {!!r.errors.length&&<p className="err">{r.errors.join(' · ')}</p>}
 {editable&&<><Field label="Бизнес-этап" options={c.funnel} value={copy.stage} on={stage=>put({...copy,stage})}/>{error&&<p className="err">{error}</p>}<B onClick={()=>{
 const bad=(fs:SchemaField[],values:Values)=>fs.some(f=>invalid(f,values[f.id]))
 if(bad(c.schema.fields,copy.values)||copy.items.some(i=>bad(c.schema.groups.find(g=>g.id===i.group)!.fields,i.values)))return fail('Проверьте обязательные поля, типы и диапазоны')
 change(()=>{const audit:string[]=[]
 function compare(before:Values,after:Values,fields:SchemaField[],item=''){
 for(const f of fields)if((before[f.id]??null)!==(after[f.id]??null))audit.push((item?'Строка '+item+' · ':'')+f.name+' '+String(before[f.id]??'—')+' → '+String(after[f.id]??'—'))
 }
 compare(r.values,copy.values,c.schema.fields)
 for(const i of copy.items)compare(r.items.find(a=>a.item_id===i.item_id)!.values,i.values,c.schema.groups.find(g=>g.id===i.group)!.fields,i.item_id)
 if(copy.stage!==r.stage)audit.push('Этап → '+c.funnel.find(f=>f.id===copy.stage)?.name)
 Object.assign(r,structuredClone(copy),{next:r.next==='manager_review'?'complete':r.next,errors:[],history:[fmt(date())+' · Проверено · '+audit.join(', '),...r.history]})
 const call=get(d.calls,r.call);call.business=r.stage;call.next=r.next
 put(structuredClone(r));fail('')
 },'Результат проверен')
 }}>Сохранить проверку</B></>}
 {r.history.map((s,i)=><small key={i}>{s}</small>)}</div>
}
function Refusals({id}:{id:string}){
 const d=useDB(s=>s.d)
 return <Grid rows={d.voice.refusals.filter(f=>f.campaign===id).map(f=>({...f,created:get(d.calls,f.call).created}))} cols={{Контакт:[r=><Ref k="contacts" id={r.contact}/>,r=>contact(d,r.contact).name],Причина:'reason',Телефон:'phone',Предприятие:[r=>get(d.companies,contact(d,r.contact).company).name],Кампания:[r=><Ref k="campaigns" id={r.campaign}/>],Дата:[r=>fmt(r.created),r=>r.created],Реплика:'quote',Запись:[r=><Ref k="calls" id={r.call} label="Транскрипт"/>],Проверка:[r=>r.checked||<button className="ref" onClick={()=>change(db=>Object.assign(db.voice.refusals.find(f=>f.id===r.id)!,{checked:'Проверено '+fmt(date())}))}>Проверить</button>]}}/>
}
function exportJson(data:unknown){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='results.json';a.click();URL.revokeObjectURL(a.href)
}
export function Results(){
 const d=useDB(s=>s.d),[p]=useSearchParams(),id=p.get('campaign')??sessionStorage.campaign??d.campaigns[0]?.id,[tab,set]=useTab(),[selected,select]=useState(''),[stage,filter]=useState(''),[review,check]=useState('')
 const c=config(d,get(d.campaigns,id))
 if(!c)return <p>Выберите кампанию, чтобы открыть её воронку и результаты.</p>
 const all=d.voice.results.filter(x=>x.campaign===id),rows=all.filter(x=>(!stage||x.stage===stage)&&(!review||x.next==='manager_review')),r=all.find(x=>x.id===selected)
 const latest=[...new Map([...rows].reverse().map(x=>[x.contact,x])).values()]
 const stages=[...c.funnel,{id:'',name:'Без этапа',color:'#a1a1aa'}]
 const groups=[...new Map([c,...new Set(all.map(r=>schema(d,r)))].flatMap(a=>a.schema.groups).map(g=>[g.id,g])).values()]
 const fields=[...new Map([c,...new Set(all.map(r=>schema(d,r)))].flatMap(a=>[...a.schema.fields,...a.schema.groups.flatMap(g=>g.fields)]).map(f=>[f.id,f])).values()]
 const columns:Cols={Контакт:[a=><button className="ref" onClick={()=>select(a.record)}>{a.name}</button>,a=>a.name],Проверка:'review',Телефон:'phone',Предприятие:'company',Этап:'stage',Далее:'next',Таблица:'group'}
 for(const f of fields){let title=f.name;if(title in columns)title+=' · '+f.id.slice(0,5);columns[title]=[a=><button className="ref" onClick={()=>select(a.record)}>{a[f.id]||'—'}</button>,a=>f.type==='number'&&a[f.id]?+a[f.id]:a[f.id]]}
 const data=rows.flatMap(row=>(row.items.length?row.items:[null]).map(item=>{
 const t=contact(d,row.contact),values={...row.values,...item?.values}
 return {id:item?.item_id||row.id,record:row.id,name:t.name,phone:t.phone,company:get(d.companies,t.company).name,stage:stages.find(s=>s.id===row.stage)?.name||'—',next:row.next,group:groups.find(g=>g.id===item?.group)?.name||'',review:row.next==='manager_review'?'На проверке':'—',...Object.fromEntries(fields.map(f=>[f.id,String(values[f.id]??'')]))}
 })).sort((a,b)=>a.phone.localeCompare(b.phone))
 return <><Switch items={['Воронка','Таблица результатов','База отказов']} value={tab} on={set}/>
 {tab===2?<Refusals id={id}/>:tab===1?<Grid rows={data} cols={columns} tools={<><Select label="Этап" opts={c.funnel.map(({id,name})=>({id,name}))} v={stage} on={filter}/><Select label="Все записи" opts={['На проверке']} v={review} on={check}/></>} actions={<Secondary on={()=>exportJson({schema:c.schema,results:rows})}>Экспорт JSON</Secondary>}/>:<div className="lanes">{stages.map(f=>{
 const group=latest.filter(x=>x.stage===f.id||!f.id&&!c.funnel.some(a=>a.id===x.stage))
 return <section key={f.id} style={{borderColor:f.color}}><b>{f.name} · {group.length}</b>{group.map(a=>{
 const t=contact(d,a.contact),q=d.voice.queue.find(q=>q.contact===t.id&&q.campaign===id)
 return <article key={a.id}><button className="ref text-left" onClick={()=>select(a.id)}>{t.name}</button><small>{t.phone}</small><p>{get(d.calls,a.call).status}</p>{[a.values,...a.items.map(i=>i.values)].map((values,j)=><p key={j}>{fields.filter(f=>values[f.id]!=null).map(f=>f.name+' · '+values[f.id]).join(', ')}</p>)}<b>{a.next}</b>{q&&fmt(q.due)}</article>
 })}</section>})}</div>}
 {r&&<Panel side title={contact(d,r.contact).name} close={()=>select('')}><Ref k="calls" id={r.call} label="Открыть разговор и источники"/><RecordDetails key={r.id} r={r} editable/><h3>История звонков</h3>{d.calls.filter(a=>a.campaign===id&&a.contact===r.contact).map(a=><Ref k="calls" key={a.id} id={a.id} label={fmt(a.created)+' · '+a.status}/>)}</Panel>}</>
}
function axes(d:DB,a:Row){
 const x=d.voice.attempts[a.id],c=version(d,a.version)?.config||config(d,get(d.campaigns,a.campaign))
 const technical=x?.technical||(['no_answer','busy','rejected','failed'][outcomes.indexOf(a.status)-4]||'answered')
 return {technical,business:c?.funnel.find(f=>f.id===a.business)?.name||'—',next:a.next||'complete',decision:a.decision||'active'}
}
export function Journal(){
 const d=useDB(s=>s.d),id=useCampaign(),[f,put]=useState<Row>({id:''})
 const rows=d.calls.filter(a=>!id||a.campaign===id).map((a):Row=>({...a,...axes(d,a),name:contact(d,a.contact).name,phone:contact(d,a.contact).phone}))
 const options:Record<string,[string,(Row|string)[]]>={agent:['Агент',d.agents],contact:['Контакт',d.contacts],technical:['Технический статус',['queued','dialing','ringing','answered','busy','no_answer','rejected','failed']],business:['Этап',[...new Set(rows.map(r=>r.business))]],decision:['Отказ',['active','refused_non_target','refused_do_not_call']]}
 return <Grid rows={rows.filter(a=>(!f.from||a.created>=f.from)&&(!f.to||a.created.slice(0,10)<=f.to)&&Object.keys(options).every(k=>!f[k]||f[k]===a[k]))} tools={<>{['from','to'].map((k,i)=><Field key={k} type="date" label={i?'По':'С'} value={f[k]} on={v=>put({...f,[k]:v})}/>)}{Object.entries(options).map(([k,[label,opts]])=><Select key={k} label={label} opts={opts} v={f[k]} on={v=>put({...f,[k]:v})}/>)}<Secondary on={()=>put({id:''})}>Сбросить</Secondary></>} cols={{Дата:[a=><Link className="ref" to={link(a.id)}>{fmt(a.created)}</Link>,a=>a.created],Контакт:'name',Телефон:'phone',Кампания:[a=><Ref k="campaigns" id={a.campaign}/>,a=>get(d.campaigns,a.campaign).name],Агент:[a=><Avatar agent={version(d,a.version)?.agent||get(d.agents,a.agent)}/>,a=>get(d.agents,a.agent).name],Длительность:[a=>duration(+a.duration),a=>+a.duration],Соединение:'technical',Этап:'business',Далее:'next',Отказ:'decision'}}/>
}
export function Call(){
 const d=useDB(s=>s.d),{id=''}=useParams(),a=get(d.calls,id),x=d.voice.attempts[id],v=version(d,a.version),r=d.voice.results.find(y=>y.call===id),q=d.voice.queue.find(q=>q.previous===id),ax=axes(d,a)
 const [time,seek]=useState(0),[play,start]=useState(false)
 const messages=x?x.path.flatMap((p,i)=>[p.question,p.answer].map((text,j)=>({text,speaker:j?'Контакт':'AI',time:String(p.time+j),source:String(i)})).filter(a=>a.text)):transcript(a).map((m,i)=>({...m,source:String(i)}))
 useEffect(()=>{if(!play)return;const timer=setInterval(()=>seek(t=>t+1),1000);return ()=>clearInterval(timer)},[play])
 useEffect(()=>{if(!play)return;if(time>=+a.duration){start(false);seek(0);return}const text=messages.filter(m=>+m.time===time).map(m=>m.text).join('. ');if(text&&window.speechSynthesis){const u=new SpeechSynthesisUtterance(text);u.lang='ru-RU';speechSynthesis.speak(u)}},[time,play])
 useEffect(()=>{if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'center'});return ()=>window.speechSynthesis?.cancel()},[])
 if(!a.id)return <Empty/>
 return <><article><Info data={{Контакт:<Ref k="contacts" id={a.contact}/>,Кампания:<Ref k="campaigns" id={a.campaign}/>,Агент:<Avatar agent={v?.agent||get(d.agents,a.agent)}/>,Время:fmt(a.created),Длительность:duration(+a.duration),Соединение:ax.technical,Этап:ax.business,Далее:ax.next,Отказ:ax.decision,Причина:d.voice.refusals.find(f=>f.call===id)?.reason||a.reason||'—',Перезвон:q?fmt(q.due):'—',Постобработка:x?.post||'—'}}/></article>
 <div className="two"><article><h2>Транскрипция</h2><p>Симуляция записи · системное озвучивание</p>
 {!!messages.length&&<div className="row"><Secondary on={()=>{window.speechSynthesis?.cancel();start(!play)}}>{play?'Пауза':'Воспроизвести'}</Secondary><input type="range" min={0} max={+a.duration} value={time} onChange={e=>{window.speechSynthesis?.cancel();seek(+e.target.value)}}/>{duration(time)}</div>}
 {messages.map((m,i)=><button id={m.speaker==='Контакт'?'source-'+m.source:undefined} key={i} className="info text-left" onClick={()=>{window.speechSynthesis?.cancel();seek(+m.time);start(true)}}><small>{duration(+m.time)} · {m.speaker}</small><p>{m.text}</p></button>)}</article>
 <article><h2>Собранные данные</h2>{r?<RecordDetails r={r}/>:<Empty/>}<h3>Вызовы API</h3>{x?.tools.map((t,i)=><pre key={i} id={'source-api-'+i}>{JSON.stringify({name:v?.tools.find(a=>a.id===t.tool)?.name,...t},null,2)}</pre>)}{!x?.tools.length&&<p>Нет вызовов</p>}</article></div></>
}
