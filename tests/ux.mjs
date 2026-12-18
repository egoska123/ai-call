import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1440,height:940}})
 page.setDefaultTimeout(5000)
 const base=process.env.BASE_URL||'http://127.0.0.1:5173'
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(base+'/results?campaign=k0&tab=1',{waitUntil:'networkidle'})
 const query=page.getByLabel('Поиск по таблице')
 await query.fill('15500')
 await page.getByText('15500',{exact:true}).first().click()
 const link=page.getByRole('dialog').getByText(/Хотим 15500/)
 await link.first().waitFor()
 assert.match(await link.first().getAttribute('href'),/#source-7$/)
 const sourcePage=page.context().waitForEvent('page')
 await link.first().click()
 const source=await sourcePage
 await source.locator('#source-7').filter({hasText:'Хотим 15500'}).waitFor({timeout:5000})
 await source.close()
 await page.getByText('История звонков',{exact:true}).waitFor()
 await page.keyboard.press('Escape')
 assert.equal(await query.inputValue(),'15500')
 await page.goto(base+'/campaigns/new?step=3')
 await page.getByText('Что попадёт в таблицу?').waitFor()
 await page.goto(base+'/campaigns/new?step=4')
 await page.getByLabel('Тест намерения').fill('не звоните')
 await page.getByText(/Завершить · Запрет звонков/).waitFor()
 await page.goto(base+'/campaigns/new?step=6')
 await page.getByText('Готовность к запуску').waitFor()
 await page.getByText('Тестовый звонок',{exact:true}).click()
 assert(await page.getByText('Запустить кампанию',{exact:true}).isDisabled())
 const ids=[]
 for(const name of ['Первая','Вторая']){
 await page.goto(base+'/campaigns/new')
 await page.fill('#name',name)
 await page.locator('.wizard nav button').nth(2).click()
 ids.push(new URL(page.url()).searchParams.get('edit'))
 if(name==='Первая'){
 await page.getByText('Добавить источник',{exact:true}).click()
 const panel=page.getByRole('dialog')
 await panel.getByLabel('Название',{exact:true}).fill('Общие цены')
 await panel.locator('input[type=file]').setInputFiles({name:'demo.csv',mimeType:'text/csv',buffer:Buffer.from('Услуга,Цена\nДиагностика,1500')})
 await panel.getByText('Сохранить',{exact:true}).click()
 }
 await page.getByLabel('Общие цены',{exact:true}).check()
 }
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('agro-demo-v1')).voice)
 const shared=state.knowledge.find(k=>k.name==='Общие цены')
 assert.equal(shared.type,'CSV')
 assert.notEqual(ids[0],ids[1])
 for(const id of ids)assert(state.drafts[id].knowledge.includes(shared.id))
 assert.deepEqual(errors,[])
 console.log('Evidence, search, preview, refusal and launch summary passed')
}finally{await browser.close()}
