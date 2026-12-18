import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage()
const base=process.env.BASE_URL||'http://127.0.0.1:5173'
const go=path=>p.goto(base+path)
const key=k=>p.keyboard.press(k)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.setDefaultTimeout(7500)
async function openAndReturn(button){
 await button.focus()
 await button.evaluate(el=>el.scrollIntoView({block:'center',inline:'center'}))
 const position=()=>button.evaluate(el=>[window.scrollY,el.closest('table')?.parentElement.scrollLeft??0,el.getBoundingClientRect().top])
 const before=await position()
 await key('Enter')
 await p.getByRole('dialog').waitFor()
 await key('Tab')
 assert(await p.locator('[role=dialog] :focus').count())
 await key('Escape')
 await p.getByRole('dialog').waitFor({state:'hidden'})
 await p.waitForFunction(el=>el===document.activeElement,await button.elementHandle())
 const after=await position()
 assert(before.every((v,i)=>Math.abs(v-after[i])<2),JSON.stringify({before,after}))
}
try{
 for(const width of [1440,390]){
 await p.setViewportSize({width,height:620})
 for(const path of ['/campaigns','/telephony','/results?campaign=k0&tab=1','/calls']){
 await go(path)
 await openAndReturn(p.getByTitle('Колонки').first())
 const header=p.locator('th[tabindex="0"]').first()
 await header.focus()
 await key('Enter')
 assert(await header.getAttribute('aria-sort'))
 }
 await go('/results?campaign=k0&tab=1')
 const query=p.getByLabel('Поиск по таблице')
 await query.fill('Пшеница')
 const last=p.locator('tbody tr').last()
 if(width===390)await last.getByLabel('Подробности').click()
 const button=width===390?p.locator('dl button.ref').last():last.locator('button.ref').last()
 await openAndReturn(button)
 assert.equal(await query.inputValue(),'Пшеница')
 await query.fill('xyzzzz987')
 await p.getByText('Очистить поиск').click()
 assert.equal(await query.inputValue(),'')
 console.log('Keyboard, scroll and filters passed',width)
 }
 await go('/campaigns/k0?test')
 const input=p.getByPlaceholder('Реплика или Поле=значение')
 for(let n=0;n<10;n++){
 await input.fill('Перезвоните в августе')
 await input.press('Enter')
 if(!await input.isVisible())break
 }
 await p.getByText('«августе» · уточнить день и время',{exact:true}).waitFor()
 await p.getByText(/Итог · .*Проверить вручную/).waitFor()
 await go('/campaigns/new?step=1')
 const upload=p.locator('input[type=file]')
 await upload.setInputFiles({name:'empty.csv',mimeType:'text/csv',buffer:Buffer.from('Номер')})
 await p.getByText(/Не удалось прочитать контакты/).waitFor()
 await upload.setInputFiles({name:'test.csv',mimeType:'text/csv',buffer:Buffer.from('Имя,Телефон,Согласие\nТест,+79991113344,Да')})
 await p.getByText('Подтвердить импорт').waitFor()
 assert.deepEqual(errors,[])
 console.log('Incomplete dates and import recovery passed')
}catch(e){console.log(p.url(),(await p.locator('body').innerText()).slice(-400));throw e}finally{await browser.close()}
