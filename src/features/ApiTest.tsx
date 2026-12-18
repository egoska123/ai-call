import { DisclosureSummary } from "@/components/ui/disclosure";
import {useEffect,useRef,useState} from 'react'
import {type Row,uid} from '@/entities/model'
import {mockApi,operationId} from '@/services/rules'
import {Field,Secondary,Check} from './fields'

export function ApiTest({row,report}:{row:Row,report:(message:string)=>void}){
 const write=row.mode==='Запись'
 const [key]=useState(uid)
 const locked=useRef(false)
 const [busy,wait]=useState(false),[message,show]=useState(''),[conflict,setConflict]=useState(false)
 const [choice,choose]=useState(''),[approved,approve]=useState(false),[done,finish]=useState(false)
 const timer=useRef<number|undefined>(undefined)
 useEffect(()=>()=>window.clearTimeout(timer.current),[])
 let data:{slots?:unknown,options?:unknown}|null|undefined
 try{data=JSON.parse(row.response||'{}')}catch{}
 const alternatives=data?.options??data?.slots
 const options:string[]=Array.isArray(alternatives)?[...new Set<string>(alternatives.filter((v:unknown)=>typeof v==='string'&&v.trim()))]:[]
 const receipt=operationId(row.response)
 const bindings=JSON.parse(row.bindings||'{}')
 const payload={method:row.method,url:row.url,query:row.query,body:row.body,parameters:row.parameters,fields:bindings,replacement:choice||undefined}
 function run(){
 if(locked.current||busy||done)return
 const retry=conflict&&write
 if(retry&&(!approved||!choice))return
 locked.current=true
 const result=mockApi(retry?{...row,code:'200'}:row,key)
 wait(true)
 show('Ожидание ответа…')
 timer.current=window.setTimeout(()=>{
 locked.current=false
 wait(false)
 const status=result.status
 const text=status===409?'Конфликт 409 · вариант недоступен':status===408?'Превышено время ожидания':data===undefined?'Неверный формат ответа':status===422&&write&&!receipt?'Запись не подтверждена · нет ID операции':status<200||status>=300?'Ошибка '+status:write?'Демо · запись подтверждена · '+receipt+(choice?' · '+choice:''):'Демо · получен ответ'
 setConflict(status===409||retry&&status>=400)
 finish(write&&!!receipt&&status>=200&&status<300)
 show(text)
 report(text)
 },Math.min(Math.max(100,result.ms),Number(row.timeout)||3000,3000))
 }
 return <>
 <p>Локальный тест · {row.mode||'Чтение'}. Запросы во внешнюю систему не отправляются.</p>
 <article><b>Данные запроса</b><pre>{JSON.stringify(payload,null,2)}</pre></article>
 {write&&<details><DisclosureSummary>Параметры подтверждения</DisclosureSummary>Ожидается поле operation_id в примере ответа. Ключ повтора · {key}</details>}
 {conflict&&write&&!busy&&<article><h3>Согласовать замену</h3>
 {options.length?<><p>Варианты из демонстрационного ответа.</p>
 <Field label="Новый вариант" options={options} value={choice} on={v=>{choose(v);approve(false)}}/>
 {choice&&<Check label={'Замена на '+choice+' согласована'} checked={approved} on={approve}/>}</>:<p>Добавьте список альтернатив options в пример ответа и повторите тест.</p>}</article>}
 <Secondary disabled={busy||done||(conflict&&write&&!approved)} on={run}>{done?'Запись завершена':busy?'Ожидание…':conflict&&write?'Проверить замену':'Тест запроса'}</Secondary>
 <pre role="status">{message}</pre>
 {message&&!busy&&<details><DisclosureSummary>Пример ответа</DisclosureSummary><pre>{row.response}</pre></details>}
 </>
}
