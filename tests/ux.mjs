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
 await page.keyboard.press('Escape')
 assert.equal(await query.inputValue(),'15500')
 await page.goto(base+'/campaigns/new?step=3')
 await page.getByText('Что попадёт в таблицу?').waitFor()
 await page.goto(base+'/campaigns/new?step=4')
 await page.getByLabel('Тест намерения').fill('не звоните')
 await page.getByText(/Завершить · Запрет звонков/).waitFor()
 await page.goto(base+'/campaigns/new?step=6')
 await page.getByText('Готовность к запуску').waitFor()
 assert.deepEqual(errors,[])
 console.log('Evidence, search, preview, refusal and launch summary passed')
}finally{await browser.close()}
