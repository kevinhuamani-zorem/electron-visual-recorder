import { Given, When, Then, Before, After } from '@cucumber/cucumber';
import { DriverManager } from '../../src/driverManager';
import { LocatorManager } from '../../src/locatorManager';
import { StepExecutor } from '../../src/stepExecutor';
import assert from 'assert';

const dm = new DriverManager();
const lm = new LocatorManager('./recorded/locators/recorded.locators');
let executor: StepExecutor;

Before(async () => {
    await dm.init();
    executor = new StepExecutor(dm, lm);
});

After(async () => {
    await dm.quit();
});

Given('el usuario navega a {string}', async (url: string) => {
    await executor.execute({ action: 'NAVEGAR', value: url });
});

When('el usuario hace click en {string}', async (locator: string) => {
    const selector = locator.startsWith('{') ? lm.resolve(locator) : locator;
    await executor.execute({ action: 'CLICK', selector });
});

When('el usuario escribe {string} en {string}', async (texto: string, locator: string) => {
    const selector = locator.startsWith('{') ? lm.resolve(locator) : locator;
    await executor.execute({ action: 'ESCRIBIR', selector, value: texto });
});

When('el usuario limpia el campo {string}', async (locator: string) => {
    const selector = locator.startsWith('{') ? lm.resolve(locator) : locator;
    await executor.execute({ action: 'LIMPIAR', selector });
});

When('el usuario selecciona {string} en {string}', async (valor: string, locator: string) => {
    const selector = locator.startsWith('{') ? lm.resolve(locator) : locator;
    await executor.execute({ action: 'SELECCIONAR', selector, value: valor });
});

When('el usuario espera {string} segundos', async (segundos: string) => {
    await executor.execute({ action: 'ESPERAR', value: segundos });
});

When('el usuario toma una captura {string}', async (_nombre: string) => {
    await executor.execute({ action: 'SCREENSHOT' });
});

Then('el usuario verifica el texto {string} en {string}', async (texto: string, locator: string) => {
    const selector = locator.startsWith('{') ? lm.resolve(locator) : locator;
    const result = await executor.execute({ action: 'VERIFICAR_TEXTO', selector, value: texto });
    assert.ok(result.success, result.message);
});

Then('el elemento {string} es visible', async (locator: string) => {
    const selector = locator.startsWith('{') ? lm.resolve(locator) : locator;
    const result = await executor.execute({ action: 'VERIFICAR_EXISTE', selector });
    assert.ok(result.success, result.message);
});

Then('el elemento {string} no es visible', async (locator: string) => {
    const selector = locator.startsWith('{') ? lm.resolve(locator) : locator;
    const result = await executor.execute({ action: 'VERIFICAR_NO_EXISTE', selector });
    assert.ok(result.success, result.message);
});
