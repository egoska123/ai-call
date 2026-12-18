import {ResponseExample} from '@/features/ResponseExample'
import {B,Link,Switch,useState,Input,Panel,PageActions,Empty,Info,Ref} from '@/components/shared/common'
import {Grid} from '@/components/shared/Grid'
import {useParams,useNavigate,useSearchParams} from 'react-router-dom'
import {change,useDB,save} from '@/stores/useDB'
import {Field,Fields,Avatar,Secondary} from '@/features/fields'
import {date,fmt,get,uid,active,pct,success,type Row} from '@/entities/model'
import {ApiTest} from '@/features/ApiTest'
import {config} from '@/services/engine'
import {toast} from 'sonner'
function speak(text:string,r:Row){
 if(!window.speechSynthesis)return toast.error('Синтез речи недоступен')
 const u=new SpeechSynthesisUtterance(text);u.lang=r.lang||'ru-RU';u.rate=+r.speed||1;u.voice=speechSynthesis.getVoices().find(v=>v.name===r.voice)||null;speechSynthesis.cancel();speechSynthesis.speak(u)
}
export function Agents(){
 const d=useDB(s=>s.d),nav=useNavigate(),{id}=useParams(),[params]=useSearchParams(),[mode,set]=useState(0),[tab,select]=useState(params.has('test')?4:0),[q,input]=useState(''),[test,ask]=useState('')
 const [r,put]=useState<Row>(()=>id&&id!=='new'?get(d.agents,id):{id:uid(),name:'',voice:'Анна',lang:'ru-RU',speed:'1',status:'Готов',intro:'Добрый день! Удобно говорить?'})
 const campaigns=(a:Row)=>d.campaigns.filter(x=>x.agent===a.id&&active(x))
 const calls=(a:Row)=>d.calls.filter(x=>x.agent===a.id&&!x.live)
 const actions=(a:Row)=><div className="row"><Secondary on={()=>nav('/agents/'+a.id+'?test')}>Тестировать</Secondary><Secondary on={()=>nav('/agents/'+a.id)}>Настроить</Secondary><details><summary>Ещё</summary><div className="stack"><button onClick={()=>save('agents',{...a,id:uid(),name:a.name+' · копия',created:date()})}>Дублировать</button><button onClick={()=>save('agents',{id:a.id,archived:'1'})}>Архивировать</button></div></details></div>
 const rows=d.agents.filter(a=>active(a)&&a.name.toLowerCase().includes(q.toLowerCase()))
 if(!id)return <><PageActions><div className="row"><Switch items={['Карточки','Таблица']} value={mode} on={set}/>{!mode&&<Input placeholder="Поиск" className="max-w-48" value={q} onChange={e=>input(e.target.value)}/>}</div><B asChild><Link to="new">Создать агента</Link></B></PageActions>
 {mode?<Grid rows={rows} cols={{Агент:[a=><Avatar agent={a}/>,a=>a.name],Голос:'voice',Роль:'role',Статус:'status',Действия:[actions]}}/>:<div className="cards">{rows.map(a=><article key={a.id}><div className="line"><Avatar agent={a}/><small>{a.status}</small></div><b>{a.role||a.goal}</b><p>{a.description}</p><Info data={{Голос:a.voice,'Кампании':campaigns(a).length,Звонки:calls(a).length,Результативность:pct(calls(a).filter(success).length,calls(a).length),Обновлено:fmt(a.updated)}}/>{actions(a)}</article>)}</div>}</>
 if(!r.id)return <Empty/>
 const answer=r.fallback||r.intro||r.prompt
 return <><Switch items={['Личность','Голос','Поведение','Общие знания','Тестирование','Кампании']} value={tab} on={select}/>
 {tab===0&&<><Avatar agent={r}/><div className="row">{['#bbf7d0','#fecaca','#bfdbfe','#ddd6fe'].map(color=><button aria-label={'Цвет '+color} className="avatar" key={color} style={{background:color}} onClick={()=>put({...r,color,photo:''})}/>)}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>150000||!/^image\/(png|jpeg|webp)$/.test(f.type))return toast.error('PNG, JPEG или WebP до 150 КБ');const reader=new FileReader();reader.onload=()=>put({...r,photo:String(reader.result)});reader.readAsDataURL(f)}}/></div><Fields row={r} on={put} fields={{name:'Имя',role:'Должность',description:'Описание',intro:'Представление'}}/></>}
 {tab===1&&<><Fields row={r} on={put} fields={{voice:['Голос',[...new Set(['Анна','Михаил',r.voice,...(window.speechSynthesis?.getVoices()||[]).map(v=>v.name)])]],lang:['Язык',['ru-RU','en-US']],speed:['Темп','number'],pause:['Пауза, мс','number']}}/><Secondary on={()=>speak(r.intro||'Здравствуйте',r)}>Прослушать системный голос</Secondary></>}
 {tab===2&&<Fields row={r} on={put} fields={{prompt:['Инструкции','textarea'],tone:'Тон',limits:'Ограничения',interrupt:['Перебивания',['Разрешены','Запрещены']],fallback:'Нестандартные вопросы',transfer:'Передача человеку'}}/>}
 {tab===3&&<Field label="Справочник" options={d.voice.knowledge} value={r.knowledge} on={knowledge=>put({...r,knowledge})}/>}
 {tab===4&&<article><h2>Симуляция</h2><p>{r.intro}</p><Field label="Реплика" value={test} on={ask}/>{test&&<p>{answer}</p>}<Secondary on={()=>speak(answer||'Здравствуйте',r)}>Голосовой тест</Secondary></article>}
 {tab===5&&campaigns(r).map(c=><Ref key={c.id} k="campaigns" id={c.id}/>)}
 <B disabled={!r.name.trim()||!r.voice} onClick={()=>{save('agents',{...r,version:String(Number(r.version||0)+1)});nav(params.get('return')?.startsWith('/campaigns/new')?params.get('return')!:'/agents')}}>Сохранить агента</B></>
}
export function Resources({api=false,names=[],campaignMode=false}:{api?:boolean,names?:string[],campaignMode?:boolean}){
 const d=useDB(s=>s.d),[p,set]=useSearchParams(),k=api?'tools':'knowledge',rows=d.voice[k],id=p.get('resource'),[tab,select]=useState(0),[query,search]=useState('')
 const [r,put]=useState<Row>({id:''})
 function closeResource(){p.delete('resource');set(p)}function open(a:Row){mark({});pick('');choose('');setParam('');setSource('');put(a);select(0);search('');p.set('resource',a.id);set(p)}
 const row=r.id===id?r:get(rows,id||'')
 const fields:Record<string,string|[string,string|string[]]>[]= [
 {name:'Название',description:'Назначение',mode:['Доступ',['Чтение','Запись']],condition:'Условия вызова'},
 {method:['HTTP-метод',['GET','POST','PUT','PATCH','DELETE']],url:'URL',query:'Query',headers:'Имена заголовков без значений',body:['Тело (демо)','textarea']},
 {auth:['Авторизация',['Нет','Bearer (макет)','API Key (макет)']]},
 {parameters:['Параметры и типы без авторизации','textarea']},
 {schema:'Схема ответа',response:['Ответ JSON','textarea'],mapping:'Сопоставление · Поле=ключ JSON'},
 {timeout:['Таймаут, мс','number'],ms:['Задержка, мс','number'],code:'HTTP-статус',error:'При ошибке'}
 ]
 const advanced=['query','headers','body','parameters','schema','response','mapping']
 const [target,pick]=useState(''),[path,choose]=useState('')
 function paths(value:unknown,prefix=''):string[]{
 if(!value||typeof value!=='object')return prefix?[prefix]:[]
 return Object.entries(value).flatMap(([k,v])=>paths(v,prefix?prefix+'.'+k:k))
 }
 let keys:string[]=[]
 try{keys=paths(JSON.parse(row?.response||'{}'))}catch{}
 const missing=(row.mapping||'').split(/[;\n]/).filter(Boolean).map(l=>l.split('=')[0].trim()).filter(n=>!names.includes(n))
 const archive:Row[]=JSON.parse(row.versions||'[]')
 const linked=(rid:string)=>d.campaigns.filter(c=>[config(d,c),d.voice.drafts[c.id]].some(cfg=>cfg&&(cfg[k].includes(rid)||(!api&&get(d.agents,cfg.agent).knowledge===rid))))
 const connections=linked(row.id)
 const malformed=(value:string)=>{try{JSON.parse(value);return false}catch{return true}}
 const badFormat=api?malformed(row.response||'{}'):row.type==='JSON'&&malformed(row.content||'')
 const [param,setParam]=useState(''),[source,setSource]=useState('')
 const [revision,revise]=useState(0)
 const [lastTest,mark]=useState<Record<string,string>>({})
 function updateSettings(value:Row){revise(n=>n+1);put(value);mark({...lastTest,[row.id]:''})}

 return <><Grid rows={rows} actions={<B onClick={()=>open({id:uid(),name:'',method:'GET',mode:'Чтение',timeout:'3000',response:'{}',type:'Текст'})}>{api?'Создать инструмент':'Добавить источник'}</B>} cols={{Название:[a=><button className="ref" onClick={()=>open(a)}>{a.name}</button>,a=>a.name],Тип:[a=>api?a.mode||'Чтение':a.type,a=>api?a.mode||'Чтение':a.type],Кампании:[a=>linked(a.id).map(c=>c.name).join(', ')||'—',a=>linked(a.id).length],Версия:[a=>a.version||'1',a=>+(a.version||1)],Описание:'description',Обновлено:'updated',...api?{Тест:[(a:Row)=>a.lastTest||'Нет теста'] as [(a:Row)=>string]}:{}}}/>
 {id&&row.id&&<Panel side title={api?'API · симуляция':'Источник знаний'} close={()=>closeResource()}>
 {api?<><p>Только демонстрационные значения. Не вводите секреты.</p><Switch items={['Основное','Запрос','Авторизация','Входные параметры','Ответ и сопоставление','Ошибки','Тестирование']} value={tab} on={select}/>
 {tab===3&&names.length>0&&<article><h3>Передать данные контакта</h3>
 <Field label="Параметр запроса" value={param} on={setParam}/><Field label="Взять значение из" options={names} value={source} on={setSource}/>
 <Secondary disabled={!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(param)||!names.includes(source)} on={()=>{
 const pairs=JSON.parse(row.bindings||'{}')
 updateSettings({...row,bindings:JSON.stringify({...pairs,[param]:source})})
 }}>Добавить параметр</Secondary></article>}
 {tab===3&&Object.entries(JSON.parse(row.bindings||'{}') as Record<string,string>).map(([key,name])=><div key={key} className="line"><span>{key} ← {name}{campaignMode&&!names.includes(name)?' · поле отсутствует':''}</span><Secondary on={()=>{const pairs=JSON.parse(row.bindings);delete pairs[key];updateSettings({...row,bindings:JSON.stringify(pairs)})}}>Убрать</Secondary></div>)}
 {tab===4&&<ResponseExample raw={row.response} on={response=>updateSettings({...row,response})}/>}
 {tab===4&&api&&campaignMode&&missing.length>0&&<p className="err">Нет полей в текущей схеме · {missing.join(', ')}. Исправьте сопоставление ниже.</p>}
 {tab===4&&names.length>0&&<article><h3>Заполнить поле из ответа</h3><p>Заполните пример ответа выше и выберите, куда записать значение.</p><Field label="Ключ из ответа" options={keys} value={path} on={choose}/><Field label="Поле контакта" options={names} value={target} on={pick}/>
 <Secondary disabled={!keys.includes(path)||!names.includes(target)} on={()=>updateSettings({...row,mapping:[...(row.mapping||'').split(/[;\n]/).filter(l=>l.trim()&&l.split('=')[0].trim()!==target),target+'='+path].join(';')})}>Связать поля</Secondary></article>}
 {tab===4&&row.mapping&&<article><h3>Предпросмотр результата</h3>
 {row.mapping.split(/[;\n]/).filter(Boolean).map((line,i)=>{
 const [name,path]=line.split('=').map(v=>v.trim())
 const value=!badFormat&&path?path.split('.').reduce((a,k)=>a?.[k],JSON.parse(row.response||'{}')):undefined
 return <div key={i} className="line"><span>{name} ← {path} · {value===undefined?'Ключ не найден':String(value??'Неизвестно')}</span>
 <Secondary on={()=>updateSettings({...row,mapping:row.mapping.split(/[;\n]/).filter(Boolean).filter((_,j)=>i!==j).join(';')})}>Убрать связь</Secondary></div>
 })}</article>}
  {tab<6&&<>
 <Fields row={row} on={updateSettings} fields={Object.fromEntries(Object.entries(fields[tab]).filter(([k])=>!advanced.includes(k)))}/>
 {Object.keys(fields[tab]).some(k=>advanced.includes(k))&&<details key={tab}><summary>Расширенные настройки</summary>
 <Fields row={row} on={updateSettings} fields={Object.fromEntries(Object.entries(fields[tab]).filter(([k])=>advanced.includes(k)))}/>
 </details>}</>}<div hidden={tab!==6}><ApiTest key={row.id+revision} row={row} report={message=>mark({...lastTest,[row.id]:message})}/></div></>:<>
 <Fields row={row} on={put} fields={{name:'Название',description:'Описание',type:['Тип',['CSV','JSON','Markdown','FAQ','Текст','Каталог','Прайс-лист','Таблица','Справочник','Инструкции','Условия сотрудничества']],content:['Содержимое','textarea']}}/>
 <input type="file" accept=".csv,.md,.txt,.json" onChange={async e=>{const f=e.target.files?.[0];if(f&&f.size<=150000)put({...row,type:({csv:'CSV',md:'Markdown',json:'JSON'} as Record<string,string>)[f.name.split('.').pop()!.toLowerCase()]||'Текст',content:await f.text()});else toast.error('До 150 КБ')}}/>
 <Field label="Тест поиска" value={query} on={search}/>{query&&<b>{row.name||'Новый источник'} · {row.type}</b>}{query&&<pre>{row.content?.split('\n').filter(l=>l.toLowerCase().includes(query.toLowerCase())).join('\n')||'Ничего не найдено'}</pre>}
 {d.agents.filter(a=>a.knowledge===row.id).map(a=><Ref key={a.id} k="agents" id={a.id}/>)}</>}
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
