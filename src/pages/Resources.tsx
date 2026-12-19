import {DropdownMenu} from "radix-ui"
import {AudioLines,SlidersHorizontal,Ellipsis,Archive,ClipboardList,PhoneCall} from "@/components/ui/icons"
import { DisclosureSummary } from "@/components/ui/disclosure";
import type {RepeatableGroup,ItemMapping} from '@/entities/voice'
import {ResponseExample} from '@/features/ResponseExample'
import {B,Link,Switch,useState,Input,Panel,PageActions,Empty,Info,Ref} from '@/components/shared/common'
import {Grid} from '@/components/shared/Grid'
import {useParams,useNavigate,useSearchParams} from 'react-router-dom'
import {change,useDB,save} from '@/stores/useDB'
import {Field,Fields,Avatar,Secondary,StatusBadge,portraits} from '@/features/fields'
import {date,fmt,get,uid,active,type Row} from '@/entities/model'
import {ApiTest} from '@/features/ApiTest'
import {config} from '@/services/engine'
import {toast} from 'sonner'
function speak(text:string,r:Row){
 if(!window.speechSynthesis)return toast.error('Синтез речи недоступен')
 const u=new SpeechSynthesisUtterance(text);u.lang=r.lang||'ru-RU';u.rate=+r.speed||1;u.voice=speechSynthesis.getVoices().find(v=>v.name===r.voice)||null;speechSynthesis.cancel();speechSynthesis.speak(u)
}
export function Agents(){
 const d=useDB(s=>s.d),nav=useNavigate(),{id}=useParams(),[params]=useSearchParams(),[tab,select]=useState(params.has('test')?2:0),[q,input]=useState(''),[test,ask]=useState('')
 const [r,put]=useState<Row>(()=>id&&id!=='new'?get(d.agents,id):{id:uid(),name:'',voice:'Анна',lang:'ru-RU',speed:'1',status:'Готов',intro:'Добрый день! Удобно говорить?'})
 const campaigns=(a:Row)=>d.campaigns.filter(x=>x.agent===a.id&&active(x))
 const calls=(a:Row)=>d.calls.filter(x=>x.agent===a.id&&!x.live)
 const actions=(a:Row)=><div className="agent-buttons">
   <B variant="secondary" onClick={()=>nav('/agents/'+a.id+'?test')}><AudioLines/>Тестировать</B>
   <B variant="outline" onClick={()=>nav('/agents/'+a.id)}><SlidersHorizontal/>Настроить</B>
   <DropdownMenu.Root>
     <DropdownMenu.Trigger asChild><B size="icon" variant="outline" aria-label={'Ещё действия для '+a.name}><Ellipsis/></B></DropdownMenu.Trigger>
     <DropdownMenu.Portal>
       <DropdownMenu.Content className="agent-menu" align="end" sideOffset={6} collisionPadding={10}>
         <DropdownMenu.Item onSelect={()=>save('agents',{...a,id:uid(),name:a.name+' копия',created:date()})}><ClipboardList size={17}/>Дублировать</DropdownMenu.Item>
         <DropdownMenu.Item onSelect={()=>save('agents',{id:a.id,archived:'1'})}><Archive size={17}/>Архивировать</DropdownMenu.Item>
       </DropdownMenu.Content>
     </DropdownMenu.Portal>
   </DropdownMenu.Root>
 </div>
 const rows=d.agents.filter(a=>active(a)&&a.name.toLowerCase().includes(q.toLowerCase()))
 if(!id)return <><PageActions><Input placeholder="Поиск по имени" className="max-w-64" value={q} onChange={e=>input(e.target.value)}/><B asChild><Link to="new">Создать агента</Link></B></PageActions>
 <div className="cards agents">{rows.map(a=><article key={a.id}>
 <div className="agent-head"><div className="agent-name"><Avatar agent={a}/><small>{a.role||a.goal||"Роль не задана"}</small></div><StatusBadge value={a.status}/></div>

 <div className="agent-stats">{[['Кампании',campaigns(a).length],['Звонки',calls(a).length]].map(([key,value])=><div key={key}><small>{key==="Кампании"?<ClipboardList size={16}/>:<PhoneCall size={16}/>}{key}</small><b>{value||0}</b></div>)}</div>
 {actions(a)}</article>)}</div>{!rows.length&&<p>Агенты не найдены</p>}</>
 if(!r.id)return <Empty/>
 const dirty=id==='new'||JSON.stringify(r)!==JSON.stringify(get(d.agents,id))
 const answer=r.fallback||r.intro||'Здравствуйте!'
 return <><Switch items={['Личность и поведение','Голос','Тестирование']} value={tab} on={select}/>
 <div className="line save-agent"><small role="status">{dirty?"Есть изменения":"Без изменений"}</small><B disabled={!r.name.trim()||!r.voice} onClick={()=>{save('agents',{...r,version:String(Number(r.version||0)+1)});nav(params.get('return')?.startsWith('/campaigns/new')?params.get('return')!:'/agents')}}>Сохранить агента</B></div>
 <div className="agent-editor"><div className="stack"><article className="agent-profile"><Avatar agent={r}/>
 {tab===0&&<><div className="row">{portraits.map((url,i)=><button key={i} aria-label={'Аватар '+(i+1)} aria-pressed={!r.photo&&r.portrait===String(i)} onClick={()=>put({...r,portrait:String(i),photo:''})}><img className="avatar" alt="" src={url}/></button>)}</div>
 <label className="upload photo-upload">Загрузить фото<input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>150000||!/^image\/(png|jpeg|webp)$/.test(f.type))return toast.error('PNG, JPEG или WebP до 150 КБ');const reader=new FileReader();reader.onload=()=>put({...r,photo:String(reader.result)});reader.readAsDataURL(f)}}/></label></>}
 </article><article><h3>Связанные кампании {campaigns(r).length}</h3>{campaigns(r).map(c=><Ref key={c.id} k="campaigns" id={c.id}/>)}</article></div>
 <article>{tab===0&&<><h2>Профиль</h2><Fields row={r} on={put} fields={{name:'Имя',role:'Должность',description:'Описание',intro:'Представление'}}/>
 <h2>Поведение</h2><Fields row={r} on={put} fields={{tone:'Тон',limits:'Ограничения',interrupt:['Перебивания',['Разрешены','Запрещены']],fallback:'Нестандартные вопросы',transfer:'Передача человеку'}}/>
 <small>Сценарий, справочники и правила задаются отдельно в каждой кампании.</small></>}
 {tab===1&&<><h2>Системный голос для примера</h2><p>Этот голос используется только для локального прослушивания. <Link className="ref" to="/telephony?tab=3">Настроить ElevenLabs для звонков</Link></p><Fields row={r} on={put} fields={{voice:['Голос',[...new Set(['Анна','Михаил',r.voice,...(window.speechSynthesis?.getVoices()||[]).map(v=>v.name)])]],lang:['Язык',['ru-RU','en-US']],speed:['Темп','number'],pause:['Пауза, мс','number']}}/><Secondary on={()=>speak(r.intro||'Здравствуйте',r)}>Прослушать системный голос</Secondary></>}
 {tab===2&&<><h2>Текстовая проба</h2><p>{r.intro}</p><Field label="Реплика" value={test} on={ask}/>{test&&<p>{answer}</p>}<Secondary on={()=>speak(answer||'Здравствуйте',r)}>Озвучить пример</Secondary>
 <h2>Голосовой тест</h2><p>Для разговора через WebRTC выберите кампанию этого агента. Сценарий и инструменты загружаются с сервера.</p>
 {campaigns(r).map(c=><Link className="ref" key={c.id} to={'/campaigns/'+c.id+'?test=voice'}>{c.name}</Link>)}
 {!campaigns(r).length&&<p>Сохраните агента и назначьте его кампании.</p>}</>}
 </article></div>
 </>
}
function ToolCampaigns({campaigns}: {campaigns: Row[]}) {
 const [expanded,setExpanded]=useState(false)
 if(!campaigns.length)return <small>Нет кампаний</small>
 return <div className="tool-campaigns">
   {(expanded?campaigns:campaigns.slice(0,2)).map(c=><span key={c.id} title={c.name}>{c.name}</span>)}
   {campaigns.length>2&&<button type="button" className="ref" aria-expanded={expanded}
     onClick={()=>setExpanded(!expanded)}>{expanded?'Свернуть':'Ещё '+(campaigns.length-2)}</button>}
 </div>
}

export function Resources({api=false,names=[],groups=[],campaignMode=false}:{api?:boolean,names?:string[],groups?:RepeatableGroup[],campaignMode?:boolean}){
 const d=useDB(s=>s.d),[p,set]=useSearchParams(),k=api?'tools':'knowledge',rows=d.voice[k],id=p.get('resource'),[tab,select]=useState(0),[query,search]=useState('')
 const [r,put]=useState<Row>({id:''})
 function closeResource(){p.delete('resource');set(p)}function open(a:Row){mark({});changeGroup('');setPosition('1');pick('');choose('');setParam('');setSource('');put(a);select(0);search('');p.set('resource',a.id);set(p)}
 const row=r.id===id?r:get(rows,id||'')
 const fields:Record<string,string|[string,string|string[]]>[]= [
 {name:'Название',description:'Назначение',mode:['Доступ',['Чтение','Запись']],condition:'Условия вызова'},
 {method:['HTTP-метод',['GET','POST','PUT','PATCH','DELETE']],url:'URL',query:'Query',headers:'Имена заголовков без значений',body:['Тело (демо)','textarea']},
 {auth:['Авторизация',['Нет','Bearer (макет)','API Key (макет)']]},
 {parameters:['Параметры и типы без авторизации','textarea']},
 {schema:'Схема ответа',response:['Ответ JSON','textarea'],mapping:'Сопоставление Поле=ключ JSON'},
 {timeout:['Таймаут, мс','number'],ms:['Задержка, мс','number'],code:'HTTP-статус',error:'При ошибке'}
 ]
 const advanced=['query','headers','body','parameters','schema','response','mapping']
 const [group,changeGroup]=useState(''),[position,setPosition]=useState('1')
 const selectedGroup=groups.find(g=>g.id===group)
 const links:ItemMapping[]=JSON.parse(row.itemMapping||'[]')
 const [target,pick]=useState(''),[path,choose]=useState('')
 function paths(value:unknown,prefix=''):string[]{
 if(!value||typeof value!=='object')return prefix?[prefix]:[]
 return Object.entries(value).flatMap(([k,v])=>paths(v,prefix?prefix+'.'+k:k))
 }
 let keys:string[]=[]
 try{keys=paths(JSON.parse(row?.response||'{}'))}catch{}
 const missing=(row.mapping||'').split(/[;\n]/).filter(Boolean).map(l=>l.split('=')[0].trim()).filter(n=>!names.includes(n))
 const archive:Row[]=JSON.parse(row.versions||'[]')
 const linked=(rid:string)=>d.campaigns.filter(c=>[config(d,c),d.voice.drafts[c.id]].some(cfg=>cfg&&(cfg[k].includes(rid))))
 const connections=linked(row.id)
 const malformed=(value:string)=>{try{JSON.parse(value);return false}catch{return true}}
 const badFormat=api?malformed(row.response||'{}'):row.type==='JSON'&&malformed(row.content||'')
 const [param,setParam]=useState(''),[source,setSource]=useState('')
 const [revision,revise]=useState(0)
 const [lastTest,mark]=useState<Record<string,string>>({})
 function updateSettings(value:Row){revise(n=>n+1);put(value);mark({...lastTest,[row.id]:''})}

 return <><Grid rows={rows} hidden={api?["Описание","Обновлено"]:[]} actions={<B onClick={()=>open({id:uid(),name:'',method:'GET',mode:'Чтение',timeout:'3000',response:'{}',type:'Текст'})}>{api?'Создать инструмент':'Добавить источник'}</B>} cols={{Название:[a=><div className="resource-name">
 <button className="ref" onClick={()=>open(a)}>{a.name}</button>
 {api&&<small className="tool-check" data-result={!a.lastTest?'none':a.lastTest.startsWith('Демо')?'success':'error'} title={a.lastTest||'Нет теста'}>
 {a.lastTest||'Нет теста'}</small>}
 </div>,a=>a.name],Тип:[a=>api?a.mode||'Чтение':a.type,a=>api?a.mode||'Чтение':a.type],Кампании:[a=>api?<ToolCampaigns campaigns={linked(a.id)}/>:linked(a.id).map(c=>c.name).join(', ')||'—',a=>linked(a.id).length],Версия:[a=>a.version||'1',a=>+(a.version||1)],Описание:'description',Обновлено:'updated'}}/>
 {id&&row.id&&<Panel side title={api?'API симуляция':'Источник знаний'} close={()=>closeResource()}>
 {api?<><p>Только демонстрационные значения. Не вводите секреты.</p><Switch items={['Основное','Запрос','Ответ и сопоставление','Тестирование']} value={tab} on={select}/>
 {tab===1&&names.length>0&&<article><h3>Передать данные контакта</h3>
 <Field label="Параметр запроса" value={param} on={setParam}/><Field label="Взять значение из" options={names} value={source} on={setSource}/>
 <Secondary disabled={!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(param)||!names.includes(source)} on={()=>{
 const pairs=JSON.parse(row.bindings||'{}')
 updateSettings({...row,bindings:JSON.stringify({...pairs,[param]:source})})
 }}>Добавить параметр</Secondary></article>}
 {tab===1&&Object.entries(JSON.parse(row.bindings||'{}') as Record<string,string>).map(([key,name])=><div key={key} className="line"><span>{key} ← {name}{campaignMode&&!names.includes(name)?' поле отсутствует':''}</span><Secondary on={()=>{const pairs=JSON.parse(row.bindings);delete pairs[key];updateSettings({...row,bindings:JSON.stringify(pairs)})}}>Убрать</Secondary></div>)}
 {tab===2&&<ResponseExample raw={row.response} on={response=>updateSettings({...row,response})}/>}
 {tab===2&&api&&campaignMode&&missing.length>0&&<p className="err">Нет полей в текущей схеме {missing.join(', ')}. Исправьте сопоставление ниже.</p>}
 {tab===2&&campaignMode&&<article><h3>Заполнить поле из ответа</h3>
 <Field label="Ключ из ответа" options={keys} value={path} on={choose}/>
 <Field label="Куда записать" options={[{id:'contact',name:'Общие данные контакта'},...groups]} value={group||'contact'} on={id=>{changeGroup(id==='contact'?'':id);pick('')}}/>
 {selectedGroup?<><Field label="Номер позиции" type="number" value={position} on={setPosition}/><Field label="Поле позиции" options={selectedGroup.fields} value={target} on={pick}/>
 <small>Нумерация с 1 внутри выбранной таблицы. Если строки нет, результат уйдёт на проверку.</small>
 <Secondary disabled={!keys.includes(path)||!selectedGroup.fields.some(f=>f.id===target)||!Number.isInteger(+position)||+position<1} on={()=>{
 const next=links.filter(l=>l.group!==group||l.field!==target||l.position!==+position)
 updateSettings({...row,itemMapping:JSON.stringify([...next,{group,field:target,position:+position,path}])})
 }}>Связать поля</Secondary></>:<><Field label="Поле контакта" options={names} value={target} on={pick}/>
 <Secondary disabled={!keys.includes(path)||!names.includes(target)} on={()=>updateSettings({...row,mapping:[...(row.mapping||'').split(/[;\n]/).filter(l=>l.trim()&&l.split('=')[0].trim()!==target),target+'='+path].join(';')})}>Связать поля</Secondary></>}</article>}
 {tab===2&&links.map((l,i)=>{
 const g=groups.find(g=>g.id===l.group),field=g?.fields.find(f=>f.id===l.field)
 return <div key={i} className="line"><span>{g?.name||'Таблица'} № {l.position} {field?.name||(campaignMode?'Проверьте поле':'Поле кампании')} ← {l.path}</span>
 <Secondary on={()=>updateSettings({...row,itemMapping:JSON.stringify(links.filter((_,j)=>i!==j))})}>Убрать связь</Secondary></div>
 })}
 {tab===2&&row.mapping&&<article><h3>Предпросмотр результата</h3>
 {row.mapping.split(/[;\n]/).filter(Boolean).map((line,i)=>{
 const [name,path]=line.split('=').map(v=>v.trim())
 const value=!badFormat&&path?path.split('.').reduce((a,k)=>a?.[k],JSON.parse(row.response||'{}')):undefined
 return <div key={i} className="line"><span>{name} ← {path} {value===undefined?'Ключ не найден':String(value??'Неизвестно')}</span>
 <Secondary on={()=>updateSettings({...row,mapping:row.mapping.split(/[;\n]/).filter(Boolean).filter((_,j)=>i!==j).join(';')})}>Убрать связь</Secondary></div>
 })}</article>}
 {[ [0],[1,2,3],[4],[5] ][tab].map(i=><div key={i} className="stack">
 <Fields row={row} on={updateSettings} fields={Object.fromEntries(Object.entries(fields[i]).filter(([k])=>!advanced.includes(k)))}/>
 {Object.keys(fields[i]).some(k=>advanced.includes(k))&&<details><DisclosureSummary>{i===3?'Дополнительные параметры':'Расширенные настройки'}</DisclosureSummary>
 <Fields row={row} on={updateSettings} fields={Object.fromEntries(Object.entries(fields[i]).filter(([k])=>advanced.includes(k)))}/>
 </details>}</div>)}
 <div hidden={tab!==3}><ApiTest key={row.id+revision} row={row} report={message=>mark({...lastTest,[row.id]:message})}/></div></>:<>
 <Fields row={row} on={put} fields={{name:'Название',description:'Описание',type:['Тип',['CSV','JSON','Markdown','FAQ','Текст','Каталог','Прайс-лист','Таблица','Справочник','Инструкции','Условия сотрудничества']],content:['Содержимое','textarea']}}/>
 <input type="file" accept=".csv,.md,.txt,.json" onChange={async e=>{const f=e.target.files?.[0];if(f&&f.size<=150000)put({...row,type:({csv:'CSV',md:'Markdown',json:'JSON'} as Record<string,string>)[f.name.split('.').pop()!.toLowerCase()]||'Текст',content:await f.text()});else toast.error('До 150 КБ')}}/>
 <Field label="Тест поиска" value={query} on={search}/>{query&&<b>{row.name||'Новый источник'} {row.type}</b>}{query&&<pre>{row.content?.split('\n').filter(l=>l.toLowerCase().includes(query.toLowerCase())).join('\n')||'Ничего не найдено'}</pre>}
 </>}
 {badFormat&&<p role="alert" className="err">Неверный формат JSON. Проверьте кавычки и скобки.</p>}
 {!!connections.length&&<p>Используется в кампаниях ниже. Активные версии сохранят прежние данные до следующего запуска.</p>}
 {connections.map(c=><Ref key={c.id} k="campaigns" id={c.id}/>)}
 {archive.map(a=><Secondary key={a.version} on={()=>put({...a,versions:row.versions,version:row.version})}>Загрузить v{a.version}</Secondary>)}
 {get(rows,row.id).id&&<Secondary on={()=>{if(confirm('Удалить из каталога? Снимки запущенных кампаний сохранятся.')){change(db=>db.voice[k]=rows.filter(a=>a.id!==row.id));closeResource()}}}>Удалить</Secondary>}<B disabled={badFormat||!row.name.trim()} onClick={()=>{
 if(api&&(!/^https?:\/\/[^@\s]+$/i.test(row.url||'')||+row.timeout>3000||+row.timeout<=0||/[:=]/.test(row.headers||'')||/bearer\s+\S+|password|token=|api[_-]?key[":=]/i.test([row.url,row.query,row.body,row.response,row.parameters].join(' '))))return toast.error('Проверьте URL, заголовки, секреты и таймаут до 3000 мс')
 const old=get(rows,row.id);const {versions,...prev}=old
 const updated={...row,...api?{lastTest:lastTest[row.id]??row.lastTest??''}:{},updated:date(),version:String(+old.version+1||1),versions:JSON.stringify(old.id?[prev,...archive]:[])}
 if(change(d=>{d.voice[k]=[updated,...rows.filter(a=>a.id!==row.id)]},'Сохранено'))closeResource()
 }}>Сохранить</B></Panel>}</>
}
