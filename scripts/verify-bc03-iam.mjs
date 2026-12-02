// Run only against a disposable local instance; this creates synthetic test accounts.
const {chromium} = await import(process.env.BC03_PLAYWRIGHT_MODULE || 'playwright');
import {resolve, join} from 'node:path';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFileSync, mkdirSync} from 'node:fs';
const target = new URL(process.env.BC03_TEST_FRONTEND || 'http://127.0.0.1:14212');
if (target.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(target.hostname) || target.username || target.password || target.pathname !== '/' || target.search || target.hash) {
  throw new Error('BC03_TEST_FRONTEND debe ser un origen local HTTP sin ruta.');
}
const url = target.origin;
const output = resolve(process.env.BC03_TEST_OUTPUT || 'artifacts/bc03-browser');
mkdirSync(output, {recursive:true});
const browser=await chromium.launch({headless:true, ...(process.env.CHROME_BIN ? {executablePath:process.env.CHROME_BIN} : {})});
const family=await (await browser.newContext({viewport:{width:1440,height:1050}})).newPage();
const psychologist=await (await browser.newContext({viewport:{width:1280,height:960}})).newPage();
const caregiver=await (await browser.newContext({viewport:{width:1280,height:960}})).newPage();
const errors=[],results=[];
for(const p of [family,psychologist,caregiver]) p.on('pageerror', e=>errors.push(e.message));
const password='Solo-Prueba-'+randomUUID();
async function register(page,role,name) {
  const email='bc03-browser-'+randomUUID()+'@example.test';
  await page.goto(url+'/register');
  await page.getByLabel('Nombres',{exact:true}).fill(name);
  await page.getByLabel('Apellidos',{exact:true}).fill('Verificación');
  await page.getByLabel('Correo electrónico',{exact:true}).fill(email);
  if(role!=='Familiar'){await page.getByRole('combobox',{name:'Tipo de usuario'}).click();await page.getByRole('option',{name:role,exact:true}).click();}
  await page.getByLabel('Contraseña',{exact:true}).fill(password);
  await page.getByLabel('Confirmar contraseña',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Crear cuenta',exact:true}).click();
  await page.waitForURL(/\/login/);
  await page.getByLabel('Correo electrónico',{exact:true}).fill(email);
  await page.getByLabel('Contraseña',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();
  await page.locator('app-layout').waitFor();
  return {email};
}
async function api(page,method,path,body) {
  return page.evaluate(async ({method,path,body})=>{
    const session=JSON.parse(sessionStorage.getItem('kinemo-iam'));
    const r=await fetch('/api/v1'+path,{method,headers:{Authorization:'Bearer '+session.credentials.token,'Content-Type':'application/json'},
      ...(body?{body:JSON.stringify(body)}:{})});
    const text=await r.text();let data=null;try{data=JSON.parse(text);}catch{}
    return {status:r.status,data};
  },{method,path,body});
}
async function ready(){await family.waitForFunction(()=>![...document.querySelectorAll('button')].find(b=>b.textContent.includes('Iniciar simulación'))?.disabled);}
async function review(){
  await psychologist.getByRole('button',{name:'Revisar alerta',exact:true}).click();
  await psychologist.getByRole('button',{name:'Confirmar revisión y continuar',exact:true}).click();
  await psychologist.locator('app-urgent-alert-gate dialog').waitFor({state:'hidden'});
}
async function closeAlert(){
  await family.getByRole('button',{name:'Marcar como atendida',exact:true}).click();
  await family.getByRole('button',{name:'Cerrar alerta',exact:true}).click();
  await ready();
}
try {
  await register(family,'Familiar','Elena');
  const professional=await register(psychologist,'Profesional de psicología','Valeria');
  const care=await register(caregiver,'Cuidador','Luis');
  await family.goto(url+'/crisis-alerts');
  await family.getByText('Aún no tienes perfiles infantiles disponibles.',{exact:false}).waitFor();
  assert.equal(await family.getByRole('button',{name:'Activar alerta SOS',exact:true}).count(),0);
  results.push('Registro e ingreso IAM desde la interfaz; cuenta familiar sin perfiles no consulta ni crea alertas ficticias');
  await family.goto(url+'/child-profile');
  await family.getByLabel('Nombre del niño',{exact:true}).fill('Mateo');
  await family.getByLabel('Apellido del niño',{exact:true}).fill('Verificación');
  await family.getByLabel('Fecha de nacimiento del niño',{exact:true}).fill('2018-04-14');
  const created=family.waitForResponse(r=>r.url().endsWith('/api/v1/children')&&r.request().method()==='POST');
  await family.getByRole('button',{name:'Registrar niño',exact:false}).click();
  const child=await (await created).json();
  const second=await api(family,'POST','/children',{firstName:'Lucía',lastName:'Verificación',birthDate:'2019-05-20'});
  assert.equal(second.status,201);
  await family.goto(url+'/my-care');
  await family.getByLabel('¿Con quién quieres trabajar?',{exact:true}).selectOption(String(child.id));
  await family.getByLabel('Correo del profesional',{exact:true}).fill(professional.email);
  const linked=family.waitForResponse(r=>r.url().endsWith('/professionals')&&r.request().method()==='POST');
  await family.getByRole('button',{name:'Autorizar profesional',exact:true}).click();
  assert.equal((await linked).status(),204);
  const invitation=await api(family,'POST','/children/'+child.id+'/care-network/invitations',{email:care.email,permissions:['canReadChildProfile']});
  assert.equal(invitation.status,201);
  await caregiver.goto(url+'/my-care');
  await caregiver.getByRole('button',{name:'Aceptar invitación',exact:true}).click();
  await caregiver.getByText('Invitación aceptada.',{exact:false}).waitFor();
  await caregiver.goto(url+'/crisis-alerts');
  await caregiver.getByRole('combobox',{name:'Perfil del niño',exact:true}).waitFor();
  assert.match(await caregiver.getByRole('combobox',{name:'Perfil del niño',exact:true}).innerText(),/Mateo/);
  await psychologist.goto(url+'/my-care');
  await psychologist.getByLabel('¿Con quién quieres trabajar?',{exact:true}).waitFor();
  await psychologist.goto(url+'/observations');
  results.push('Perfil infantil del equipo, invitación del cuidador y autorización real del psicólogo compatibles con BC03');
  await family.goto(url+'/crisis-alerts');
  await ready();
  const selector=family.getByRole('combobox',{name:'Perfil del niño',exact:true});
  assert.match(await selector.innerText(),/Mateo/);
  await family.getByRole('listbox').waitFor({state:'hidden'});
  await selector.click();await family.getByRole('option',{name:'Lucía Verificación',exact:true}).click();
  await family.getByRole('listbox').waitFor({state:'hidden'});
  await ready();assert.match(await selector.innerText(),/Lucía/);
  await family.getByRole('listbox').waitFor({state:'hidden'});
  await selector.click();await family.getByRole('option',{name:'Mateo Verificación',exact:true}).click();
  await family.getByRole('listbox').waitFor({state:'hidden'});
  await ready();
  await family.getByRole('button',{name:'Iniciar simulación (evento en 5 s)',exact:true}).click();
  assert.equal(await selector.getAttribute('aria-disabled'),'true');
  const automatic=await family.waitForResponse(r=>r.url().endsWith('/simulated-bracelet-events')&&r.request().method()==='POST');
  const receipt=await automatic.json();assert.equal(automatic.status(),201);assert.equal(receipt.alert.childId,String(child.id));
  await psychologist.locator('app-urgent-alert-gate dialog').waitFor({state:'visible',timeout:15000});
  await psychologist.locator('app-urgent-alert-gate dialog').getByText('Mateo Verificación',{exact:true}).waitFor();
  await psychologist.keyboard.press('Escape');
  assert.equal(await psychologist.locator('app-urgent-alert-gate dialog').evaluate(el=>el.open),true);
  const before=psychologist.url();
  const moved=await psychologist.evaluate(()=>window.ng.getComponent(document.querySelector('app-layout')).router.navigateByUrl('/profile'));
  assert.equal(moved,false);assert.equal(psychologist.url(),before);
  await family.getByRole('button',{name:'Marcar como atendida',exact:true}).waitFor();
  await family.screenshot({path:join(output, 'familia.png')});
  await psychologist.screenshot({path:join(output, 'psicologia.png')});
  await review();
  assert.equal((await api(family,'GET','/crisis-alerts/'+receipt.alert.id)).data.status,'ACTIVE');
  results.push('Selección de dos pacientes por nombre; evento automático dirigido al perfil correcto y aviso profesional bloqueante con JWT');
  await closeAlert();
  await family.getByRole('button',{name:'Probar fallo de 1 s',exact:true}).click();
  await family.getByText('Conexión de la pulsera restablecida',{exact:true}).first().waitFor();
  await family.getByText('Pulsera desconectada',{exact:true}).first().waitFor();
  await family.getByLabel('¿Qué está sucediendo? (opcional)',{exact:true}).fill('Contingencia manual después de desconexión');
  await family.getByRole('button',{name:'Activar alerta SOS',exact:true}).click();
  await psychologist.locator('app-urgent-alert-gate dialog').waitFor({state:'visible',timeout:15000});
  await review();await closeAlert();
  await family.reload();await ready();
  await family.getByText('Pulsera desconectada',{exact:true}).first().waitFor();
  results.push('Fallo de un segundo, SOS manual, aviso profesional e historial que se conserva al recargar');
  await family.setViewportSize({width:390,height:844});
  await family.waitForTimeout(600);
  await family.getByRole('heading',{name:'Perfil seleccionado',exact:true}).scrollIntoViewIfNeeded();
  assert.equal(await family.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await family.screenshot({path:join(output, 'movil.png')});
  await family.setViewportSize({width:1440,height:1050});
  await family.goto(url+'/clinical-guidance-routine-management');
  await family.getByRole('heading').first().waitFor();
  assert.ok(!family.url().includes('/login'));
  await family.goto(url+'/observations');
  await family.getByRole('heading').first().waitFor();
  assert.ok(!family.url().includes('/login'));
  results.push('Vista móvil y navegación de regreso a rutinas e historial del equipo sin errores JavaScript');
  assert.deepEqual(errors,[]);
  writeFileSync(join(output, 'browser-results.json'),JSON.stringify({results,errors},null,2));
  console.log(JSON.stringify({results,errors},null,2));
} catch(error) {
  await family.screenshot({path:join(output, 'failure-family.png')}).catch(()=>{});
  await psychologist.screenshot({path:join(output, 'failure-professional.png')}).catch(()=>{});
  throw error;
} finally {await browser.close();}
